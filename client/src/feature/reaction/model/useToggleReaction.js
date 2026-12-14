import { useToggleReactionMutation } from "../../post/api/postApi";
import { useSelector } from "react-redux";

export const useToggleReaction = ({ postId, type, reacted }) => {
    const currentUser = useSelector((s) => s.login.currentUser);

    const [toggleReaction, { isLoading }] = useToggleReactionMutation();

    const handleToggleReaction = async () => {
        if (!currentUser?.email || isLoading) return;

        try {
            await toggleReaction({ postId, type, reacted }).unwrap();
        } catch (e) {
            console.error(e);
        }
    };

    return {
        isLoading,
        handleToggleReaction,
    };
};
