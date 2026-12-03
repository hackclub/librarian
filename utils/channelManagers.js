require("dotenv").config();

const CHANNEL_MANAGER_ROLE_ID = "Rl0A";
const FLARON_BASE_URL = "https://flaron.halceon.dev";

async function fetchFromFlaron(channel) {
  try {
    const res = await fetch(
      `${FLARON_BASE_URL}/cman/${encodeURIComponent(channel)}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json.error || !Array.isArray(json.data)) return null;
    return json.data;
  } catch (err) {
    console.error(`[channelManagers] Flaron fallback failed for ${channel}:`, err.message);
    return null;
  }
}

module.exports = async function getChannelManagers(channel) {
  const myHeaders = new Headers();
  myHeaders.append("Cookie", `d=${process.env.SLACK_USER_COOKIE}`);

  const formdata = new FormData();
  formdata.append("token", process.env.SLACK_BROWSER_TOKEN);
  formdata.append("entity_id", channel);

  const requestOptions = {
    method: "POST",
    headers: myHeaders,
    body: formdata,
    redirect: "follow",
  };

  let request;
  try {
    request = await fetch(
      "https://slack.com/api/admin.roles.entity.listAssignments",
      requestOptions,
    );
  } catch (err) {
    console.error(`[channelManagers] fetch failed for ${channel}:`, err.message);
    return await fetchFromFlaron(channel);
  }

  if (!request.ok) {
    console.error(`[channelManagers] HTTP ${request.status} for ${channel}`);
    return await fetchFromFlaron(channel);
  }

  const json = await request.json();

  if (!json.ok) {
    console.error(
      `[channelManagers] Slack API error for ${channel}: ${json.error || "unknown_error"}`,
    );
    return await fetchFromFlaron(channel);
  }

  const assignment = json.role_assignments?.find(
    (a) => a.role_id === CHANNEL_MANAGER_ROLE_ID,
  );
  return assignment?.users || [];
};
