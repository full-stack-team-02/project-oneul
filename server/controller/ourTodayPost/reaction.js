import mongoose from "mongoose";
import Reaction from "../../models/reactionSchema.js";
import OurToday from "../../models/ourTodaySchema.js";
import { buildPostPipeline } from "./postQueryBuilder.js";

const VALID_REACTIONS = ["heart", "like", "smile", "sad", "angry"];

// 토글이 아니라 클라이언트가 원하는 상태(reacted)로 맞춘다: 같은 요청을 여러 번 보내도 결과가 같다
const setOurTodayReaction = async (req, res) => {
    try {
        const { id, reactionType, reacted } = req.body;
        const userEmail = req.user.email;

        if (!VALID_REACTIONS.includes(reactionType)) {
            return res.status(400).json({
                message: "유효하지 않은 reaction type 입니다.",
            });
        }
        if (typeof reacted !== "boolean") {
            return res.status(400).json({
                message: "reacted 값은 true 또는 false 여야 합니다.",
            });
        }
        if (!mongoose.isObjectIdOrHexString(id)) {
            return res.status(400).json({
                message: "유효하지 않은 게시글 id 입니다.",
            });
        }

        const postId = new mongoose.Types.ObjectId(id);
        if (!(await OurToday.exists({ _id: postId }))) {
            return res.status(404).json({
                message: "게시글이 존재하지 않습니다.",
            });
        }

        const filter = { postId, userEmail, type: reactionType };

        if (reacted) {
            try {
                await Reaction.updateOne(
                    filter,
                    { $setOnInsert: filter },
                    { upsert: true },
                );
            } catch (error) {
                // 동시 요청이 먼저 만들었으면 이미 원하는 상태다
                if (error.code !== 11000) throw error;
            }
        } else {
            await Reaction.deleteOne(filter);
        }

        // 화면이 바로 쓸 수 있도록 이 게시글의 최신 리액션 집계를 돌려준다
        const [post] = await OurToday.aggregate([
            { $match: { _id: postId } },
            ...buildPostPipeline(userEmail),
        ]);

        return res.status(200).json({
            postId,
            reactions: post.reactions,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            message: "서버 에러",
        });
    }
};

export { setOurTodayReaction };
