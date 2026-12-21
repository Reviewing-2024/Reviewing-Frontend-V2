import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../api/axiosInstance.js';

import CourseCard from '../components/component/CourseCard';
import SearchBar from '../components/component/SearchBar';
import Pagination from '../components/component/Pagination.jsx';
import SkeletonList from '../components/component/SkeletonCard.jsx';
import RecommendModal from '../components/component/RecommendModal.jsx';
import MainSection from '../components/section/MainSection.jsx';

import '../asserts/scss/section/_main.scss'




const Search = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const search_keyword = (searchParams.get("s"));
    const [course, setCourse] = useState([]);
    const [totalPages, setTotalPages] = useState(0);
    const [error, setError] = useState(null);
    const [recommend_modal, setRecommend_modal] = useState(false);

    const page = Number(searchParams.get('page')) || 1;
    const ITEMS_PER_PAGE = 20;

    // 지금 화면에 필요한 요청을 구분하는 값 (검색어 + 페이지)
    const requestKey = `${search_keyword ?? ''}|${page}`;
    // 마지막으로 응답(성공 또는 실패)을 받은 요청의 key. 처음엔 아무것도 받지 않았으므로 null
    const [loadedKey, setLoadedKey] = useState(null);
    // 요청 중 여부는 따로 저장하지 않고 계산한다:
    // "지금 필요한 key의 응답을 아직 못 받았다" = 요청 중
    // → 첫 화면(loadedKey=null)부터 스켈레톤이 보이고, 검색어·페이지가 바뀌는 즉시 스켈레톤으로 바뀐다.
    // → effect 안에서 setIsFetching(true)를 동기 호출할 필요가 없어 불필요한 재렌더링도 없다.
    const isFetching = loadedKey !== requestKey;

    //스크롤 사이트 상단으로 올리기
    // 로딩 표시는 실제 요청 상태(isFetching)가 담당하므로 여기서는 스크롤만 한다.
    // (이전에는 600ms 타이머가 응답 전에 로딩을 꺼서 "찾지 못했어요"가 잠깐 보였음)
    useEffect(() => {
        window.scrollTo({
            top: 0,
            left: 0,
            behavior: 'smooth'
        });
    }, [page])


    //강의 조회
    // 검색어·페이지(requestKey)가 바뀔 때마다 요청을 보내고, 상태는 응답 콜백 안에서만 바꾼다.
    useEffect(() => {
        // 검색어·페이지가 바뀌거나 페이지를 떠나면 진행 중인 요청을 취소하기 위한 컨트롤러
        const controller = new AbortController();

        api.get(
            '/api/v1/search',
            {
                params: {
                    keyword: search_keyword,
                    page: page - 1,
                    size: ITEMS_PER_PAGE
                },
                signal: controller.signal,
            }
        )
            .then((res) => {
                setCourse(res.data.data.content);
                setTotalPages(res.data.data.page.totalPages);
                setError(null);
                setLoadedKey(requestKey);
            })
            .catch((error) => {
                // 취소된 요청(이전 검색어·페이지)은 무시한다.
                // 상태를 바꾸면 새로 시작한 요청의 스켈레톤이나 결과를 덮어쓸 수 있으므로 아무것도 하지 않는다.
                if (error.code === 'ERR_CANCELED') return;

                console.error(error);
                setError(error);
                setCourse([]);
                setTotalPages(0);
                setLoadedKey(requestKey);
            });

        return () => controller.abort();
    }, [requestKey, search_keyword, page]);


    return (
        <MainSection
            title="검색페이지"
            description="검색 페이지입니다.">

            <section id='searchPage'>
                <div className='home__banner'>
                    <img className='banner' src="/img/banner.png" alt="banner" />
                </div>
                <SearchBar />
                <div className='search_item_section'>
                    <div className="search__item">
                        {/* 요청 중 → 오류 → 결과 없음 → 결과 있음 순서로 판단 */}
                        {isFetching ? (
                            <SkeletonList />
                        ) : error ? (
                            <div className='empty-result' role='alert'>
                                <h3>검색 중 문제가 발생했어요.</h3>
                                <p>잠시 후 다시 시도해 주세요.</p>
                            </div>
                        ) : course.length === 0 ? (
                            <div className='empty-result'>
                                <h3>[{search_keyword}]에 대한 강의를 찾지 못했어요.</h3>
                                <p>다른 검색어로 다시 시도해 보세요.</p>
                            </div>
                        ) : (
                            <div className='item__card'>
                                {course.map(course => (
                                    <CourseCard
                                        course={course}
                                        key={course.id}
                                    />
                                ))}
                            </div>
                        )}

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
                </div>

            </section>
        </MainSection>

    )
}

export default Search