"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import SearchModal from "./SearchModal";

const SearchContext = createContext({
  isOpen: false,
  openSearch: () => {},
  closeSearch: () => {},
  toggleSearch: () => {},
});

export function useGlobalSearch() {
  return useContext(SearchContext);
}

export default function SearchProvider({ children }) {
  const [isOpen, setIsOpen] = useState(false);
  const [seedQuery, setSeedQuery] = useState("");

  const openSearch = useCallback((initial = "") => {
    if (typeof initial === "string") setSeedQuery(initial);
    setIsOpen(true);
  }, []);

  const closeSearch = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleSearch = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  useEffect(() => {
    const handleGlobalKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, []);

  return (
    <SearchContext.Provider value={{ isOpen, openSearch, closeSearch, toggleSearch }}>
      {children}
      <SearchModal
        isOpen={isOpen}
        onClose={closeSearch}
        initialQuery={seedQuery}
      />
    </SearchContext.Provider>
  );
}
