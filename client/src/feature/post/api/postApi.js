import { apiSlice } from "../../../shared/api/apiSlice";

export const postApi = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        // 게시글 조회
        getPosts: builder.query({
            // email은 서버로 보내지 않고 사용자별 캐시를 나누는 키로만 쓴다 (사용자는 토큰으로 확인)
            query: ({ type }) =>
                type === "mine" ? "/ourToday/posts/me" : "/ourToday/posts",

            providesTags: (result) =>
                result
                    ? [
                          ...result.map((post) => ({
                              type: "Post",
                              id: post._id,
                          })),
                          { type: "Post", id: "LIST" },
                      ]
                    : [{ type: "Post", id: "LIST" }],
        }),

        // 베스트 게시글 조회
        getBestPost: builder.query({
            query: () => "/ourToday/posts/best",
            providesTags: (result) =>
                result ? [{ type: "Post", id: result._id }] : [],
        }),

        // 게시글 검색: 목록과 같은 태그를 제공해 리액션/수정/삭제 시 함께 갱신된다
        searchPosts: builder.query({
            // email은 사용자별 캐시를 나누는 키로만 쓴다
            query: ({ keyword }) =>
                `/search?value=${encodeURIComponent(keyword)}`,
            providesTags: (result) => [
                ...(result ?? []).map((post) => ({ type: "Post", id: post._id })),
                { type: "Post", id: "LIST" },
            ],
        }),

        // 게시글 생성
        createPost: builder.mutation({
            query: (body) => ({
                url: "/ourToday/write",
                method: "POST",
                body,
            }),

            invalidatesTags: [{ type: "Post", id: "LIST" }],
        }),

        // 게시글 수정
        updatePost: builder.mutation({
            query: ({ postId, content }) => ({
                url: "/ourToday/update",
                method: "PUT",
                body: {
                    id: postId,
                    content,
                },
            }),

            invalidatesTags: (_, __, { postId }) => [
                { type: "Post", id: postId },
            ],
        }),

        // 게시글 삭제
        deletePost: builder.mutation({
            query: (postId) => ({
                url: "/ourToday/delete",
                method: "DELETE",
                body: {
                    _id: postId,
                },
            }),

            invalidatesTags: [{ type: "Post", id: "LIST" }],
        }),

        // Reaction 상태 변경
        toggleReaction: builder.mutation({
            // reacted는 현재 상태, 서버에는 바꾸고 싶은 상태(!reacted)를 보낸다
            query: ({ type, postId, reacted }) => ({
                url: "/ourToday/reaction",
                method: "PUT",
                body: {
                    id: postId,
                    reactionType: type,
                    reacted: !reacted,
                },
            }),

            // 목록 전체를 다시 받지 않고, 이 게시글을 가진 캐시(목록 all/mine, 베스트, 검색)만 직접 고친다
            async onQueryStarted(
                { postId, type, reacted },
                { dispatch, getState, queryFulfilled },
            ) {
                const caches = postApi.util
                    .selectInvalidatedBy(getState(), [
                        { type: "Post", id: postId },
                    ])
                    .filter(({ endpointName }) =>
                        ["getPosts", "getBestPost", "searchPosts"].includes(
                            endpointName,
                        ),
                    );

                const patchAll = (recipe) =>
                    caches.map(({ endpointName, originalArgs }) =>
                        dispatch(
                            postApi.util.updateQueryData(
                                endpointName,
                                originalArgs,
                                (draft) => {
                                    const posts = Array.isArray(draft)
                                        ? draft
                                        : [draft];
                                    const post = posts.find(
                                        (p) => p?._id === postId,
                                    );
                                    if (post?.reactions) recipe(post);
                                },
                            ),
                        ),
                    );

                // optimistic update
                const patches = patchAll((post) => {
                    post.reactions[type].count += reacted ? -1 : 1;
                    post.reactions[type].reacted = !reacted;
                });

                try {
                    const { data } = await queryFulfilled;
                    // 서버가 돌려준 최신 집계로 덮어써서 다른 사용자의 변경까지 반영
                    patchAll((post) => {
                        post.reactions = data.reactions;
                    });
                } catch {
                    patches.forEach((patch) => patch.undo());
                }
            },
        }),
    }),
});

export const {
    useGetPostsQuery,
    useGetBestPostQuery,
    useSearchPostsQuery,
    useCreatePostMutation,
    useUpdatePostMutation,
    useDeletePostMutation,
    useToggleReactionMutation,
} = postApi;
