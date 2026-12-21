import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance.js';

import { mypage_Sort_Category, mypage_Review_Category } from '../data/mypagedata'
import ImgModal from '../components/component/ImgModal';
import ReviewDropdown from '../components/component/ReviewDropdown';
import DeleteReviewModal from '../components/component/DeleteReviewModal';
import MypageUserReviewCard from '../components/component/MypageUserReviewCard';
import MainSection from '../components/section/MainSection';

import '../asserts/scss/section/_mypage.scss'

// 리뷰 탭 이름 → API state 값
// 컴포넌트 상태를 쓰지 않는 순수 함수라 컴포넌트 밖에 둔다 (effect 의존성에 넣지 않아도 됨)
const getState = (category) => {
  if (category === '검토중') return 'PENDING';
  if (category === '승인됨') return 'APPROVED';
  if (category === '거절됨') return 'REJECTED';
  return '';
}

const REVIEWS_PER_PAGE = 5;

const Mypage = () => {
  const { sortCategory } = useParams();
  const navigate = useNavigate();

  const [current_category, setCurrent_category] = useState('review');
  const [review_current_category, setReview_current_category] = useState('전체 리뷰');
  const [reviews, setReviews] = useState([]);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  // 첫 페이지 로딩: 지금 탭(requestKey)의 첫 응답을 아직 못 받았으면 로딩 중 (저장하지 않고 계산)
  const requestKey = review_current_category;
  const [loadedKey, setLoadedKey] = useState(null);
  const isInitialLoading = loadedKey !== requestKey;
  const [error, setError] = useState(null);
  // 무한 스크롤로 다음 페이지를 불러오는 중인지
  const [loadingMore, setLoadingMore] = useState(false);
  // 다음 페이지 응답이 도착했을 때 탭이 그대로인지 확인하기 위한 현재 탭 값
  const currentKeyRef = useRef(requestKey);
  const [isImgModalOpen, setIsImgModalOpen] = useState(false);
  const [openReviewId, setOpenReviewId] = useState(null);

  const [openDropdownId, setOpenDropdownId] = useState(null);
  const [selectedReviewId, setSelectedReviewId] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  useEffect(() => {
    setCurrent_category(sortCategory ?? 'review');
  }, [sortCategory]);


  //accessToken없으면 메인화면으로
  useEffect(() => {
    const accessToken = localStorage.getItem("accessToken");

    if (!accessToken) {
      alert("로그인이 필요합니다.");
      navigate('/');
    }
  }, [navigate]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("ko-KR");
  };

  //리뷰 요청 (첫 페이지): 탭이 바뀔 때마다 새로 불러온다
  useEffect(() => {
    currentKeyRef.current = requestKey;

    // 탭이 바뀌거나 화면을 떠나면 진행 중인 요청을 취소
    const controller = new AbortController();

    api.get(
      '/api/v1/members/me/reviews',
      {
        params: {
          state: getState(requestKey),
          page: 0,
          size: REVIEWS_PER_PAGE
        },
        signal: controller.signal,
      }
    )
      .then((response) => {
        const data = response.data.data;

        setReviews(data.content);
        setHasMore(data.content.length > 0 && !data.last);
        setPage(0);
        setError(null);
        setLoadedKey(requestKey);
      })
      .catch((error) => {
        // 취소된 이전 탭의 요청은 상태를 바꾸지 않는다
        if (error.code === 'ERR_CANCELED') return;

        console.error(error);
        setError(error);
        setReviews([]);
        setHasMore(false);
        setLoadedKey(requestKey);
      });

    return () => controller.abort();
  }, [requestKey]);

  //리뷰 요청 (다음 페이지): 무한 스크롤
  const loadMore = useCallback(() => {
    if (isInitialLoading || loadingMore || !hasMore) return;

    const key = requestKey;
    const nextPage = page + 1;
    setLoadingMore(true);

    api.get(
      '/api/v1/members/me/reviews',
      {
        params: {
          state: getState(key),
          page: nextPage,
          size: REVIEWS_PER_PAGE
        },
      }
    )
      .then((response) => {
        // 응답이 오기 전에 탭이 바뀌었다면 다른 탭 목록에 섞이지 않도록 버린다
        if (currentKeyRef.current !== key) return;

        const data = response.data.data;

        setReviews(prev => [...prev, ...data.content]);
        setHasMore(data.content.length > 0 && !data.last);
        setPage(nextPage);
      })
      .catch((error) => {
        console.error(error);
      })
      .finally(() => {
        setLoadingMore(false);
      });
  }, [isInitialLoading, loadingMore, hasMore, requestKey, page]);


  //리뷰 삭제
  const deleteReview = async () => {
    try {

      await api.delete(
        `/api/v1/reviews/${selectedReviewId}`
      );

      setReviews(prev =>
        prev.filter(review => review.reviewId !== selectedReviewId)
      );

      setIsDeleteModalOpen(false);
      setSelectedReviewId(null);

      alert("리뷰가 삭제되었습니다.");

    } catch (error) {
      alert("리뷰 삭제에 실패했습니다.");
    }
  };


  // 스크롤 감지
  // (탭이 바뀔 때의 초기화는 위의 첫 페이지 effect가 응답과 함께 처리한다)
  const handleScroll = useCallback(() => {
    const { scrollHeight, scrollTop, clientHeight } = document.documentElement;
    if (scrollHeight - scrollTop - clientHeight < 100) {
      loadMore();
    }
  }, [loadMore]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);


  return (
    <MainSection
      title="마이페이지"
      description="마이 페이지입니다.">

      <div id='mypage' role='mypage'>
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
          <div className='review-category'>
            <ul>
              {mypage_Review_Category.map((Review_Category, key) => {
                const isActive = review_current_category === Review_Category.title;
                return (
                  <li key={key}>
                    <button
                      onClick={() => setReview_current_category(Review_Category.title)}
                      className={isActive ? 'active' : ''}
                      disabled={isActive}
                    >
                      {Review_Category.title}
                      {isActive && <div className="underline" />}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <div className='user_review'>

            {/* 첫 로딩 중 → 오류 → 결과 없음 → 결과 있음 순서로 판단 */}
            {isInitialLoading ? (
              <p>로딩중...</p>
            ) : error ? (
              <div className='empty-result' role='alert'>
                <h3>리뷰를 불러오지 못했어요.</h3>
                <p>잠시 후 다시 시도해 주세요.</p>
              </div>
            ) : reviews.length === 0 ? (
              <div className='empty-result'>
                <h3>작성한 리뷰가 없습니다.</h3>
                <p>강의를 수강하고 첫 리뷰를 작성해보세요!</p>
              </div>
            ) : (
              reviews.map((review) => (
                <MypageUserReviewCard
                  key={review.reviewId}
                  review={review}
                  openReviewId={openReviewId}
                  setOpenReviewId={setOpenReviewId}
                  isImgModalOpen={isImgModalOpen}
                  setIsImgModalOpen={setIsImgModalOpen}
                  openDropdownId={openDropdownId}
                  setOpenDropdownId={setOpenDropdownId}
                  setSelectedReviewId={setSelectedReviewId}
                  setIsDeleteModalOpen={setIsDeleteModalOpen}
                />
              ))
            )}

            {/* 다음 페이지(무한 스크롤) 로딩 */}
            {loadingMore && <p>로딩중...</p>}
            {isDeleteModalOpen && (
              <DeleteReviewModal
                onClose={() => {
                  setIsDeleteModalOpen(false);
                  setSelectedReviewId(null);
                }}
                onDelete={deleteReview}
              />
            )}

          </div>
        </div>
      </div>
    </MainSection>
  )
}

export default Mypage;