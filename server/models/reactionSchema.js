import { Schema, model } from "mongoose";

// 리액션 종류의 기준. controller와 집계 파이프라인이 이 값을 가져다 쓴다
export const REACTION_TYPES = ["heart", "like", "smile", "sad", "angry"];

const reactionSchema = new Schema(
    {
        postId: {
            type: Schema.Types.ObjectId,
            ref: "OurToday",
            required: true,
            index: true,
        },

        userEmail: {
            type: String,
            ref: "User",
            required: true,
            index: true,
        },

        type: {
            type: String,
            enum: REACTION_TYPES,
            required: true,
            index: true,
        },
    },
    { timestamps: true },
);

// 동일 사용자가 같은 reaction 중복 방지
reactionSchema.index({ postId: 1, userEmail: 1, type: 1 }, { unique: true });

export default model("Reaction", reactionSchema, "reaction");
