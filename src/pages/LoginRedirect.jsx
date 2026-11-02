import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import { useAuth } from "../context/AuthContext";

const LoginRedirect = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    const run = async () => {
      const api = axios.create({
        baseURL: import.meta.env.VITE_API_BASE_URL,
        withCredentials: true,
      });

      // Access Token 발급 요청
      const res = await api.post("/api/v1/auth/access", null, {
        headers: {
          Accept: "application/json",
        },
      });

      const accessToken = res.headers.authorization;
      const username = res.data.data.name;
      const profileImage = res.data.data.profileImage;

      // Access Token이 없는 경우
      if (!accessToken) {
        alert("access token을 받지 못했어요.");
        navigate("/");
        return;
      }

      // Access Token을 이용해서 Channel Talk Member ID 요청
      const memberResponse = await api.get(
        "/api/v1/members/channelTalk/encode",
        {
          headers: {
            Authorization: accessToken,
          },
        }
      );


      //  로그인 정보 저장
      login(
        accessToken,
        username,
        profileImage
      );

      // 홈으로 이동
      navigate("/");

    };

    run().catch((e) => {
      alert("로그인 처리 중 오류가 발생했어요.");
      navigate("/");
    });
  }, [navigate, login]);

  return <div style={{ padding: 40 }}></div>;
};

export default LoginRedirect;