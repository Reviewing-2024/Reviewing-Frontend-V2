import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance.js';

import { RiArrowDropDownLine } from "react-icons/ri";

import '../asserts/scss/section/_main.scss'

import SearchBar from '../components/component/SearchBar';
import CourseCard from '../components/component/CourseCard';
import Pagination from '../components/component/Pagination';
import SkeletonList from '../components/component/SkeletonCard.jsx'
import MainSection from '../components/section/MainSection.jsx';

import { useAuth } from "../context/AuthContext";
import { main_Sort_Category } from '../data/platform.js';


const Home = () => {
  const params = useParams();
  const { logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const dropdownRef = useRef(null);

  const [courses, setCourses] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [platform, setPlatform] = useState([]);
  const [category, setCategory] = useState([]);
  const [subCategory, setSubCategory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [current_category, setCurrent_category] = useState({ title: "기본순", sort: 'createdAt' });
  const [sort_category_open, setSort_category_open] = useState(false);

  const page = Number(searchParams.get('page')) || 1;
  const ITEMS_PER_PAGE = 20;

  //스크롤 사이트 상단으로 올리기
  // 스켈레톤은 실제 강의 요청 상태(isFetching)가 담당하므로 여기서는 스크롤만 한다.
  // (이전에는 600ms·300ms 타이머로 스켈레톤을 껐다 켜서, 응답이 늦으면 이전 목록이 잠깐 보였음)
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'smooth'
    });
  }, [page])

  //플랫폼 및 카테고리 헤더 선택 영역
  const platformTitle = platform.map(p => p.englishName);
  const categoryTitle = category.map(c => c.slug);
  const subCategoryTitle = subCategory.map(s => s.slug)

  const selectedPlatform =
    params.platform && platformTitle.includes(params.platform)
      ? params.platform
      : null;

  const selectedCategory =
    params.category
      ? params.category
      : params.platform && categoryTitle.includes(params.platform)
        ? params.platform
        : null;


  const selectedSubCategory =
    searchParams.getAll('sub')
      .filter(sub => subCategoryTitle.includes(sub));



  //platform 요청

  useEffect(() => {
    const fetchplatform = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await api.get('/api/v1/platforms');

        setPlatform(res.data.data);

      } catch (e) {
        setError(e);
      } finally {
        setLoading(false);
      }
    };

    fetchplatform();

  }, []);


  //selectedPlatform가 있을시 category요청

  useEffect(() => {
    if (!selectedPlatform) {
      setCategory([]);
      setSubCategory([])
      return;
    }

    const fetchcategory = async () => {
      try {
        setLoading(true);
        setError(null);

       const res = await api.get('/api/v1/categories', {
          params: {
            platformName: selectedPlatform
          }
        });

        setCategory(res.data.data);

      } catch (e) {
        setError(e);
      } finally {
        setLoading(false);
      }
    };

    fetchcategory();

  }, [selectedPlatform]);

  //selectedCategory가 있을시 subcategory 요청

  useEffect(() => {
    if (!selectedPlatform || !selectedCategory) {
      setSubCategory([]);
      return;
    }

    const fetchsubcategory = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await api.get('/api/v1/subcategories', {
          params: {
            platformName: selectedPlatform,
            ...(selectedCategory && { categorySlug: selectedCategory })
          }
        });

        const filterRes = res.data.data.filter(
          (sub) => sub.slug !== selectedCategory
        )

        setSubCategory(filterRes);

      } catch (e) {
        setError(e);
      } finally {
        setLoading(false);
      }
    };

    fetchsubcategory();

  }, [selectedPlatform, selectedCategory]);


  //강의 요청
  // 지금 화면에 필요한 강의 목록 조건을 하나의 문자열로 만든 값 (요청 구분용 key)
  // 배열(selectedSubCategory)은 렌더링마다 새로 만들어지므로 문자열로 바꿔 effect가 조건이 바뀔 때만 실행되게 한다.
  const courseQuery = JSON.stringify({
    platform: selectedPlatform,
    category: selectedCategory,
    subCategories: selectedSubCategory,
    sort: current_category.sort,
    page,
  });
  // 마지막으로 응답(성공 또는 실패)을 받은 조건. 처음엔 null
  const [loadedQuery, setLoadedQuery] = useState(null);
  // 요청 중 여부는 저장하지 않고 계산: 지금 조건의 응답을 아직 못 받았으면 요청 중 → 스켈레톤
  const isFetching = loadedQuery !== courseQuery;
  const [courseError, setCourseError] = useState(null);
  // 찜 토글 후 목록을 다시 불러오기 위한 값. courseQuery에는 넣지 않아서 스켈레톤 없이 조용히 갱신된다.
  const [refreshCount, setRefreshCount] = useState(0);

  useEffect(() => {
    const query = JSON.parse(courseQuery);
    // 조건이 바뀌거나 화면을 떠나면 진행 중인 요청을 취소
    const controller = new AbortController();

    api.get('/api/v1/courses', {
      params: {
        ...(query.platform && { platform: query.platform }),
        ...(query.category && { category: query.category }),
        ...(query.subCategories.length > 0 && {
          subCategories: query.subCategories
        }),
        sort: query.sort,
        page: query.page - 1,
        size: ITEMS_PER_PAGE,
      },
      signal: controller.signal,
    })
      .then((response) => {
        setCourses(response.data.data.content);
        setTotalItems(response.data.data.page.totalElements);
        setTotalPages(response.data.data.page.totalPages);
        setCourseError(null);
        setLoadedQuery(courseQuery);
      })
      .catch((error) => {
        // 취소된 이전 조건의 요청은 상태를 바꾸지 않는다
        if (error.code === 'ERR_CANCELED') return;

        console.error(error);
        setCourseError(error);
        setCourses([]);
        setTotalPages(0);
        setLoadedQuery(courseQuery);
      });

    return () => controller.abort();
  }, [courseQuery, refreshCount, ITEMS_PER_PAGE]);


  //서브 카테고리 다중선택 토글
  const handleSubToggle = (slug) => {
    const prev = searchParams.getAll("sub");

    let next;

    if (prev.includes(slug)) {
      next = prev.filter(s => s !== slug);
    } else {
      next = [...prev, slug];
    }

    const params = new URLSearchParams(searchParams);
    params.delete("sub");

    next.forEach(s => params.append("sub", s));

    setSearchParams(params);
  };

  if (error) return <div>에러가 발생했습니다</div>;


  return (
    <MainSection
      title="메인"
      description="메인 페이지입니다.">

      <div id='home' role='home'>
        <div className='home__banner'>
          <img className='banner' src="/img/banner.png" alt="banner" />
        </div>
        <SearchBar />
        <nav className='home__platform'>
          <ul className='platform_container'>
            <li>
              <Link
                to={'/'}
                className={!selectedPlatform ? 'active' : ''}
              >
                전체 플랫폼
              </Link>
            </li>
            {platform.map((platform, key) => (
              <li key={key}>
                <Link
                  to={`/${platform.englishName}`}
                  className={selectedPlatform === platform.englishName ? 'active' : ''}
                >
                  {platform.koreanName}
                </Link>
              </li>
            ))}
          </ul>
          {selectedPlatform && (
            <ul className='category_container'>
              <li>
                <Link
                  to={selectedPlatform ? `/${selectedPlatform}` : `/`}
                  className={!selectedCategory ? 'active' : ''}
                >
                  전체 카테고리
                </Link>
              </li>
              {loading ? (
                <li> </li>
              ) : (category.map((category, key) => (
                <li key={key}>
                  <Link
                    to={selectedPlatform ? `/${selectedPlatform}/${category.slug}` : `${category.slug}`}
                    className={selectedCategory === category.slug ? 'active' : (params.platform === category.slug ? 'active' : '')}
                  >
                    {category.name}
                  </Link>
                </li>
              ))
              )}
            </ul>
          )}

          {selectedCategory && (
            <ul className='sub_category_container'>
              <li>
                <Link
                  to={selectedCategory ? `/${selectedPlatform}/${selectedCategory}` : `/`}
                  className={selectedSubCategory.length === 0 ? 'active' : ''}
                >
                  전체
                </Link>
              </li>
              {loading ? (
                <li> </li>
              ) : (subCategory.map((subCategory, key) => (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => handleSubToggle(subCategory.slug)}
                    className={
                      selectedSubCategory.includes(subCategory.slug)
                        ? "active" : ""
                    }
                  >
                    {subCategory.name}
                  </button>
                </li>
              ))
              )}
            </ul>
          )}
        </nav>
        <div className='home_item_section'>
          <div className='home__item'>
            <div className="sort-category-dropdown" ref={dropdownRef}>
              <button
                className="dropdown-button"
                onClick={() => setSort_category_open(!sort_category_open)}
              >
                {current_category.title}
                <RiArrowDropDownLine />
              </button>

              {sort_category_open && (
                <ul className="dropdown-menu">
                  {main_Sort_Category.map((sort_category) => (
                    <li
                      key={sort_category.sort}
                      onClick={() => {
                        setCurrent_category(sort_category);
                        setSort_category_open(false);
                      }}
                      className={`home-dropdown__item ${current_category.sort === sort_category.sort ? "active" : ""
                        }`}
                    >
                      {sort_category.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {/* 요청 중 → 오류 → 결과 순서로 판단 */}
            {isFetching ? (
              <SkeletonList />
            ) : courseError ? (
              <div className='empty-result' role='alert'>
                <h3>강의 목록을 불러오지 못했어요.</h3>
                <p>잠시 후 다시 시도해 주세요.</p>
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
      </div>
    </MainSection>
  )
}

export default Home