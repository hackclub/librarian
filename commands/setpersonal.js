const getChannelManagers = require("../utils/channelManagers");

/**
 * @param {{app: import('@slack/bolt').App}} param1
 */
module.exports = async function ({ app, prisma }) {
    app.command("/setpersonal", async ({ command, body, ack, respond }) => {
        await ack();
        const channelId = body.channel_id;
        const channel = await app.client.conversations.info({
            channel: body.channel_id,
        });
        const user = await app.client.users.info({
            user: command.user_id,
        });
        const channelManagers = await getChannelManagers(body.channel_id);
        const isManager = channelManagers
            ? channelManagers.includes(command.user_id)
            : channel.channel.creator === command.user_id;
        if (!isManager && !user.user.is_admin && command.user_id != "U04CBLNSVH6")
            return await respond(
                channelManagers === null
                    ? "Couldn't verify channel managers right now. Please try again later or ask a workspace admin."
                    : "Only channel managers and workspace admins can mark a channel as personal",
            );
        const channelRecord = await prisma.channel.findFirst({
            where: {
                id: channelId,
            },
        });
        if (!channelRecord)
            await prisma.channel.create({
                data: {
                    id: channelId,
                    personal: true,
                },
            });
        else if (channelRecord.personal) {
            await prisma.channel.update({
                where: {
                    id: channelId,
                },
                data: {
                    personal: false,
                },
            });
            return await respond(
               "This channel has been marked as regular. Run this command again to mark it as personal.",
            );
        }

        else
            await prisma.channel.update({
                where: {
                    id: channelId,
                },
                data: {
                    personal: true
                },
            });
        await respond("Your channel has been marked as personal. Run this command again to mark it as regular.")
    });
};
