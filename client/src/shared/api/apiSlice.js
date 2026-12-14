import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { setUserLogout } from "../../feature/login/logInSlice";

export const API_URL =
    process.env.NODE_ENV === "production"
        ? process.env.REACT_APP_API_URL
        : "http://localhost:8000";

// 프로필 이미지 주소의 앞부분. DB 값("images/profile/<파일명>") 앞에 붙여 쓴다
// 배포: Cloudinary에서 직접 받음 (값이 없으면 서버를 거쳐 Cloudinary로 리다이렉트) / 개발: server/images/profile
export const IMAGE_URL =
    process.env.NODE_ENV === "production"
        ? process.env.REACT_APP_IMAGE_URL || API_URL
        : API_URL;

const rawBaseQuery = fetchBaseQuery({
    baseUrl: API_URL,
    prepareHeaders: (headers) => {
        const token = localStorage.getItem("token");
        if (token) headers.set("Authorization", `Bearer ${token}`);
        return headers;
    },
});

// 토큰이 없거나 만료되어 401이 오면 로그인 상태와 캐시를 비우고 로그인 화면으로 보낸다
const baseQuery = async (args, api, extraOptions) => {
    const result = await rawBaseQuery(args, api, extraOptions);
    if (result.error?.status === 401) {
        localStorage.removeItem("token");
        api.dispatch(setUserLogout());
        api.dispatch(apiSlice.util.resetApiState());
        // shortcut: router를 import하면 순환 참조라 전체 새로고침으로 이동, 전역 인증 가드를 만들면 그쪽으로 옮길 것
        if (window.location.pathname !== "/logIn") window.location.replace("/logIn");
    }
    return result;
};

export const apiSlice = createApi({
    reducerPath: "api",
    baseQuery,
    tagTypes: ["Post", "Comment"],
    endpoints: () => ({}),
});
