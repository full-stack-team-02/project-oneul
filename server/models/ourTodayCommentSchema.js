import { Schema, model } from "mongoose";
import { getCurrentTime } from "../utils/utils.js";

const commentSchema = new Schema({
    // 게시글별 댓글 수 집계($lookup)가 컬렉션 전체를 훑지 않도록 인덱스
    postId : { type:Schema.Types.ObjectId, ref: 'OurToday', index: true },
    commentUser : { type: String,  ref: 'User' },
    commentUserNickName : { type: String, ref: 'User'},
    commentProfileImg : String,
    commentText : String,
    createdAt : {type: String, default: getCurrentTime},
})

export default model("Comment", commentSchema, "comment");