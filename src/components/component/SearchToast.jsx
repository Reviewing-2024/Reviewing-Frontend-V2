import React from 'react'

import '../../asserts/scss/component/_Toast.scss'
import { FaCircleCheck } from "react-icons/fa6";


const SearchToast = () => {

  return (
    <div className="search_toast">
      <FaCircleCheck /> 검색어를 입력하면 결과가 표시돼요.
    </div>
  )
}

export default SearchToast
