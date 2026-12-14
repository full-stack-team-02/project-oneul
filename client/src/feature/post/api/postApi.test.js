/**
 * @jest-environment node
 */
// node 환경 + whatwg-fetch(CRA 폴리필에 포함)로 fetchBaseQuery를 실제로 돌리고, fetch만 가짜로 바꾼다
import { Headers, Request, Response } from "whatwg-fetch";
import { configureStore } from "@reduxjs/toolkit";
import rootReducer from "../../../store/rootReducer";
import { apiSlice } from "../../../shared/api/apiSlice";
import { postApi } from "./postApi";

const reactions = (heart, reacted) => ({
    heart: { count: heart, reacted },
    like: { count: 0, reacted: false },
    smile: { count: 0, reacted: false },
    sad: { count: 0, reacted: false },
    angry: { count: 0, reacted: false },
});
const post = (id, heart = 0) => ({ _id: id, reactions: reactions(heart, false) });
const json = (status, body) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "Content-Type": "application/json" },
    });

Object.assign(global, { Headers, Request, Response });

let store;
beforeEach(async () => {
    global.localStorage = { getItem: () => "tok", removeItem: jest.fn() };
    global.window = { location: { pathname: "/ourToday", replace: jest.fn() } };
    store = configureStore({
        reducer: rootReducer,
        middleware: (gdm) => gdm().concat(apiSlice.middleware),
    });
    // 목록(all)과 베스트 캐시를 서버 응답으로 채운다
    global.fetch = jest.fn(async (req) =>
        req.url.endsWith("/best")
            ? json(200, post("p1"))
            : json(200, [post("p1"), post("p2")]),
    );
    await store.dispatch(postApi.endpoints.getPosts.initiate({ type: "all", email: "a" }));
    await store.dispatch(postApi.endpoints.getBestPost.initiate("a"));
});

const listP1 = () =>
    postApi.endpoints.getPosts.select({ type: "all", email: "a" })(store.getState()).data[0];
const best = () => postApi.endpoints.getBestPost.select("a")(store.getState()).data;

test("성공: 즉시 반영 후 서버 집계로 덮어쓰고 목록을 다시 받지 않는다", async () => {
    let resolve;
    global.fetch = jest.fn(() => new Promise((r) => (resolve = r)));
    const done = store.dispatch(
        postApi.endpoints.toggleReaction.initiate({ postId: "p1", type: "heart", reacted: false }),
    );
    await Promise.resolve();
    expect(listP1().reactions.heart).toEqual({ count: 1, reacted: true });
    expect(best().reactions.heart).toEqual({ count: 1, reacted: true });

    // 다른 사용자가 동시에 눌러 서버 집계는 2
    resolve(json(200, { postId: "p1", reactions: reactions(2, true) }));
    await done;
    expect(listP1().reactions.heart).toEqual({ count: 2, reacted: true });
    expect(best().reactions.heart).toEqual({ count: 2, reacted: true });

    const [req] = global.fetch.mock.calls[0];
    expect(await req.json()).toEqual({ id: "p1", reactionType: "heart", reacted: true });
    expect(req.headers.get("Authorization")).toBe("Bearer tok");
    expect(global.fetch).toHaveBeenCalledTimes(1); // 목록 refetch 없음
});

test("실패: optimistic 변경을 되돌린다", async () => {
    global.fetch = jest.fn(async () => json(500, { message: "서버 에러" }));
    await store.dispatch(
        postApi.endpoints.toggleReaction.initiate({ postId: "p1", type: "heart", reacted: false }),
    );
    expect(listP1().reactions.heart).toEqual({ count: 0, reacted: false });
    expect(best().reactions.heart).toEqual({ count: 0, reacted: false });
});

test("401: 토큰·로그인 상태·캐시를 비우고 로그인 화면으로 보낸다", async () => {
    global.fetch = jest.fn(async () => json(401, { message: "유효하지 않은 토큰입니다." }));
    await store.dispatch(
        postApi.endpoints.toggleReaction.initiate({ postId: "p1", type: "heart", reacted: false }),
    );
    expect(localStorage.removeItem).toHaveBeenCalledWith("token");
    expect(store.getState().login.isLogin).toBe(false);
    expect(store.getState().api.queries).toEqual({});
    expect(window.location.replace).toHaveBeenCalledWith("/logIn");
});

test("검색 결과 캐시도 리액션 변경이 반영된다", async () => {
    global.fetch = jest.fn(async () => json(200, [post("p1")]));
    await store.dispatch(postApi.endpoints.searchPosts.initiate({ keyword: "a(b", email: "a" }));
    const [searchReq] = global.fetch.mock.calls[0];
    expect(searchReq.url).toBe("http://localhost:8000/search?value=a(b");

    global.fetch = jest.fn(async () =>
        json(200, { postId: "p1", reactions: reactions(1, true) }),
    );
    await store.dispatch(
        postApi.endpoints.toggleReaction.initiate({ postId: "p1", type: "heart", reacted: false }),
    );
    const searched = postApi.endpoints.searchPosts.select({ keyword: "a(b", email: "a" })(
        store.getState(),
    ).data[0];
    expect(searched.reactions.heart).toEqual({ count: 1, reacted: true });
});
