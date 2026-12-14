import React from "react";
import styled from "styled-components";
import TabMenu from "../../../feature/post/ui/TabMenu/TabMenu";
import PostCard from "../../../feature/post/ui/PostCard/PostCard";
import CommentBS from "../../../feature/comment/ui/CommentBS";
import { useSelector } from "react-redux";
import { useGetPostsQuery } from "../../../feature/post/api/postApi";

const OurToday = () => {
    const { tab } = useSelector((s) => s.post);
    const { currentUser } = useSelector((s) => s.login);

    // 새로고침 직후 사용자 정보가 오기 전에 email 없는 캐시로 한 번 더 요청하지 않도록 skip
    const { data: posts = [], isLoading } = useGetPostsQuery(
        { type: tab, email: currentUser.email },
        { skip: !currentUser.email },
    );

    if (isLoading) return <div>로딩중...</div>;
    return (
        <>
            <TabMenu />
            <PostList>
                {posts.map((post) => (
                    <li key={post._id}>
                        <PostCard post={post} />
                    </li>
                ))}
            </PostList>
            {/* 삭제 모달은 CommentBS 안에서 렌더된다 */}
            <CommentBS />
        </>
    );
};

export default OurToday;

const PostList = styled.ul`
    list-style-type: none;
    padding: 1.4375rem 1.25rem 4.375rem;
    margin: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.25rem;
`;
