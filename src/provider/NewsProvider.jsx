/* eslint-disable react/prop-types */

import { NewsContext } from "../conext";
import { useNewsQuery } from "../hooks";

const NewsProvider = ({ children }) => {
  const { newsData, error, loading, noData, retry } = useNewsQuery();
  return (
    <NewsContext.Provider value={{ newsData, error, loading, noData, retry }}>
      {children}
    </NewsContext.Provider>
  );
};

export default NewsProvider;
