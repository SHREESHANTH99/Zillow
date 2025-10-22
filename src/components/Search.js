import { useState, useEffect } from "react";
import houses from "../assets/houses.png";

const Search = () => {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkIfMobile();
    window.addEventListener("resize", checkIfMobile);
    return () => window.removeEventListener("resize", checkIfMobile);
  }, []);

  return (
    <div
      className="bg-center bg-cover min-h-[45vh] sm:min-h-[50vh] md:min-h-[55vh] flex items-center justify-center px-4 py-12 md:p-6 relative"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.4)), url(${houses})`,
        backgroundPosition: "center 30%",
      }}
    >
      <div
        className={`absolute ${
          isMobile ? "top-6" : "top-8"
        } left-0 right-0 text-center px-4`}
      >
        <h2 className="text-white text-2xl sm:text-3xl md:text-4xl font-heading font-bold mb-1 md:mb-2 text-shadow">
          Find Your Perfect Home
        </h2>
        <p className="text-white text-sm sm:text-base md:text-lg opacity-90 font-sans text-shadow-sm max-w-xl mx-auto">
          Search from thousands of properties on the blockchain
        </p>
      </div>
      <div className="bg-white bg-opacity-95 p-4 sm:p-6 md:p-8 rounded-xl shadow-2xl w-full max-w-xs sm:max-w-lg md:max-w-3xl transform transition-all border border-gray-100 mt-8 md:mt-4">
        <form className="flex flex-col gap-4">
          <div className="flex-grow relative">
            <div className="absolute inset-y-0 left-0 pl-3 sm:pl-4 flex items-center pointer-events-none">
              <svg
                className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                ></path>
              </svg>
            </div>
            <input
              type="text"
              placeholder={
                isMobile
                  ? "Enter location"
                  : "Search by city, neighborhood, or ZIP code"
              }
              className="w-full pl-10 sm:pl-12 p-3 sm:p-4 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent shadow-sm font-sans text-sm sm:text-base"
            />
          </div>
          <button
            type="submit"
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white w-full md:w-auto px-6 sm:px-8 py-3 sm:py-4 rounded-lg hover:from-blue-700 hover:to-blue-800 transition duration-300 font-heading font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5 text-sm sm:text-base"
          >
            Search Properties
          </button>
        </form>
      </div>
    </div>
  );
};

export default Search;
