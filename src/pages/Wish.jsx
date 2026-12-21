import React, { useState, useEffect } from 'react'
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance.js';

import CourseCard from '../components/component/CourseCard';
import Pagination from '../components/component/Pagination';
import SkeletonList from '../components/component/SkeletonCard.jsx';
import MainSection from '../components/section/MainSection.jsx';

import '../asserts/scss/section/_wish.scss'

import { mypage_Sort_Category, mypage_Review_Category } from '../data/mypagedata'
import { PiDotsThreeOutlineFill } from "react-icons/pi";
import { FaHeart, FaRegHeart, FaThumbsDown, FaThumbsUp } from "react-icons/fa6";



const Wish = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { sortCategory } = useParams();
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [courseCount, setCourseCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [current_category, setCurrent_category] = useState('wish');

  const accessToken = localStorage.getItem("accessToken");
  const page = Number(searchParams.get('page')) || 1;
  const ITEMS_PER_PAGE = 20;

  useEffect(() => {
    if (sortCategory) {
      setCurrent_category(sortCategory);
    } else {
      setCurrent_category('wish');
    }
  }, [sortCategory]);

  //access토큰 없으면 메인페이지로
  useEffect(() => {
        const accessToken = localStorage.getItem("accessToken");
    
        if (!accessToken) {
          alert("로그인이 필요합니다.");
          navigate('/');
        }
      }, [navigate]);

  // 지금 화면에 필요한 요청을 구분하는 값 (로그인 토큰 + 페이지)
  const requestKey = `${accessToken ?? ''}|${page}`;
  // 마지막으로 응답(성공 또는 실패)을 받은 요청의 key. 처음엔 null
  const [loadedKey, setLoadedKey] = useState(null);
  // 요청 중 여부는 저장하지 않고 계산: 지금 필요한 key의 응답을 아직 못 받았으면 요청 중
  const isFetching = loadedKey !== requestKey;
  const [error, setError] = useState(null);
  // 찜 해제 후 목록을 다시 불러오기 위한 값. requestKey에는 넣지 않아서 스켈레톤 없이 조용히 갱신된다.
  const [refreshCount, setRefreshCount] = useState(0);

  //강의 조회
  useEffect(() => {
    // 페이지가 바뀌거나 화면을 떠나면 진행 중인 요청을 취소
    const controller = new AbortController();

    api.get(
      '/api/v1/members/me/wishes',
      {
        params: {
          page: page - 1, size: ITEMS_PER_PAGE
        },
        signal: controller.signal,
      }
    )
      .then((response) => {
        setCourses(response.data.data.content);
        setCourseCount(response.data.data.page.totalElements);
        setTotalPages(response.data.data.page.totalPages);
        setError(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        // 취소된 이전 요청은 상태를 바꾸지 않는다 (새 요청의 결과를 덮어쓰지 않도록)
        if (error.code === 'ERR_CANCELED') return;

        console.error(error);
        setError(error);
        setCourses([]);
        setTotalPages(0);
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [requestKey, page, refreshCount]);


  return (
    <MainSection
      title="찜"
      description="찜 페이지입니다.">

      <div id='wish' role='wish'>
        <p className='mypage-title'>마이페이지</p>
        <nav className='sort-category'>
          <ul>
            {mypage_Sort_Category.map((categoryItem, key) => (
              <li key={key}>
                <Link
                  to={`/mypage${categoryItem.src}`}
                  className={current_category === categoryItem.slug ? 'active' : ''}
                >
                  {categoryItem.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <div className='wishlist_count'>
            <FaHeart /> <span>찜한 강의</span><span className='courseCount'>{courseCount}개</span>
          </div>

          <div className='home__item'>
            {/* 요청 중 → 오류 → 결과 없음 → 결과 있음 순서로 판단 */}
            {isFetching ? (
              <SkeletonList />
            ) : error ? (
              <div className='empty-result' role='alert'>
                <h3>찜한 강의를 불러오지 못했어요.</h3>
                <p>잠시 후 다시 시도해 주세요.</p>
              </div>
            ) : courses.length === 0 ? (
              <div className='empty-result'>
                <h3>찜한 강의가 없습니다.</h3>
                <p>강의를 찜해 여기에서 확인해보세요!</p>
              </div>
            ) : (
              <div className='item__card'>
                {courses.map(course => (
                  <CourseCard
                    course={course}
                    key={course.id}
                    onAction={() => setRefreshCount((count) => count + 1)}
                  />
                ))}
              </div>
            )}
          </div>

        </div>
        {totalPages > 0 && (
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(p) => {
              const newParams = new URLSearchParams(searchParams);

              newParams.set("page", p);

              setSearchParams(newParams);
            }}
          />
        )}
      </div>
    </MainSection>
  )
}

export default Wish
