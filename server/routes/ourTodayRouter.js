import express from "express";
import { toggleOurTodayReaction } from "../controller/ourTodayPost/reaction.js";
import { authenticateToken } from "../controller/myMind/authenticateToken.js";
import {
    createPostOurToday,
    deleteOurTodayPost,
    getMyTodayPost,
    getOurTodayBestPost,
    getOurTodayPost,
    updateOurTodayPost,
} from "../controller/ourTodayPost/ourToday.js";
import {
    createCommentOurToday,
    deleteOurTodayComment,
    getOurTodayComment,
    updateOurTodayComment,
} from "../controller/ourTodayPost/comment.js";

const ourTodayRouter = express.Router();

// 인기 게시글
ourTodayRouter.get("/posts/best", authenticateToken, getOurTodayBestPost);

// 게시글
ourTodayRouter.get("/posts", authenticateToken, getOurTodayPost);
ourTodayRouter.get("/posts/me", authenticateToken, getMyTodayPost);
ourTodayRouter.post("/write", createPostOurToday);
ourTodayRouter.put("/update", updateOurTodayPost);
ourTodayRouter.delete("/delete", deleteOurTodayPost);

// 리액션
ourTodayRouter.put("/reaction", authenticateToken, toggleOurTodayReaction);

// 댓글
ourTodayRouter.get("/checkPostComment/:postId", getOurTodayComment);
ourTodayRouter.post("/writeComment", createCommentOurToday);
ourTodayRouter.put("/updateComment", updateOurTodayComment);
ourTodayRouter.delete("/deleteComment", deleteOurTodayComment);

export default ourTodayRouter;
