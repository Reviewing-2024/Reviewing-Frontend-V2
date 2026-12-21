import React, { useState, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import '../../asserts/scss/section/_main.scss'

import { IoIosSearch } from 'react-icons/io';

import RecommendModal from '../component/RecommendModal'
import SearchToast from './SearchToast';

const Search = () => {
  const [searchParams] = useSearchParams();
  const [searchKeyword, setSearchKeyword] = useState(searchParams.get("s") ?? "");
  const [recommend_modal, setRecommend_modal] = useState(false);
  const [nosearch_toast, setNosearch_toast] = useState(false);
  const navigate = useNavigate();
  const toastTimer = useRef(null)


  //검색 페이지 이동
  const handleSearch = (e) => {
    if (!searchKeyword) {
      setNosearch_toast(true)

      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => { setNosearch_toast(null) }, 3000);

      return;
    }
    // &, #, % 등이 들어간 검색어도 쿼리가 깨지지 않도록 인코딩
    navigate(`/search?s=${encodeURIComponent(searchKeyword)}`);
  };

  //강의 추천 모달 오픈
  const handelRecommendModal = () => {
    if (!searchKeyword) {
      setNosearch_toast(true)

      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => { setNosearch_toast(null) }, 3000);

      return;
    }
    else {
      setRecommend_modal(true)
    }

  }


  return (
    <div id='search'>
      <div className='search-bar'>
        <div className='search-Input'>
          <img className='search-icon' src="/img/Logo.png" alt="search-icon" />
          <input
            className='searchinput'
            type='search'
            placeholder='강의 제목, 강사, 플랫폼을 검색해보세요'
            value={searchKeyword}
            onChange={e => setSearchKeyword(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                handleSearch();
              }
            }}
          />
          <button className='search-btn' onClick={handleSearch}><IoIosSearch /></button>
        </div>
      </div>
      <div>
          <button className='recommand-btn' onClick={handelRecommendModal} >
          ✨ 강의 추천받기
      </button>
      </div>
      {recommend_modal && (
        <RecommendModal onClose={() => setRecommend_modal(false)} searchKeyword={searchKeyword} />
      )}

      {nosearch_toast && (
        <SearchToast />
      )}
    </div>


  )
}

export default Search