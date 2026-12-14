import OurToday from "../../models/ourTodaySchema.js";
import { buildPostPipeline } from "../ourTodayPost/postQueryBuilder.js";

// 검색어를 정규식이 아닌 글자 그대로 찾도록 특수문자를 escape (잘못된 정규식 500, ReDoS 방지)
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 목록과 같은 형태(reactions, commentCount, isMine)로 검색 결과를 돌려준다
const searchKeyword = async (req, res) => {
    const { value } = req.query;
    if (!value || typeof value !== "string") {
        return res.status(400).json({ message: "Search value is required" });
    }

    try {
        const posts = await OurToday.aggregate([
            { $match: { content: { $regex: escapeRegex(value), $options: "i" } } },
            { $sort: { _id: -1 } },
            ...buildPostPipeline(req.user.email),
        ]);

        res.json(posts);
    } catch (error) {
        res.status(500).json({ message: "Failed to search" });
    }
};

export { searchKeyword };
