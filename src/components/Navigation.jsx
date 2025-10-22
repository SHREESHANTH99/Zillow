import React, { useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/logo.svg";

const Navigation = ({ account, setAccount }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const connectHandler = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({
          method: "eth_requestAccounts",
        });
        setAccount(accounts[0]);
      } catch (error) {
        console.error("User denied account access");
      }
    } else {
      alert("Please install MetaMask!");
    }
  };

  return (
    <nav className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 shadow-2xl sticky top-0 z-50 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex-shrink-0 flex items-center group">
            <img
              src={logo}
              alt="Millow Logo"
              className="h-10 w-10 object-contain mr-2 transform group-hover:scale-110 group-hover:rotate-12 transition-transform duration-300"
            />
            <h1 className="text-white text-3xl font-display font-bold tracking-tight group-hover:text-yellow-300 transition-colors duration-300">
              Millow
            </h1>
          </div>
          <div className="hidden md:flex items-center">
            <div className="ml-10 flex items-baseline space-x-8">
              <Link
                to="/"
                className="text-white hover:bg-blue-900 hover:bg-opacity-75 px-3 py-2 rounded-lg text-md font-heading font-medium transition-colors duration-200"
              >
                Home
              </Link>
              <Link
                to="/buy"
                className="text-blue-100 hover:bg-blue-900 hover:bg-opacity-75 px-3 py-2 rounded-lg text-md font-heading font-medium transition-colors duration-200"
              >
                Buy
              </Link>
              <Link
                to="/sell"
                className="text-blue-100 hover:bg-blue-900 hover:bg-opacity-75 px-3 py-2 rounded-lg text-md font-heading font-medium transition-colors duration-200"
              >
                Sell
              </Link>
              <Link
                to="/rent"
                className="text-blue-100 hover:bg-blue-900 hover:bg-opacity-75 px-3 py-2 rounded-lg text-md font-heading font-medium transition-colors duration-200"
              >
                Rent
              </Link>
            </div>
          </div>
          <div className="flex items-center">
            <button
              onClick={account ? null : connectHandler}
              className="bg-gradient-to-r from-yellow-400 to-orange-500 text-gray-900 px-6 py-2.5 rounded-xl hover:from-yellow-500 hover:to-orange-600 transform hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center font-heading font-bold border-2 border-white/30"
            >
              {account ? (
                <>
                  <span className="animate-pulse mr-2">🟢</span>
                  <span className="bg-white/20 px-2 py-1 rounded-lg">
                    {`${account.slice(0, 6)}...${account.slice(-4)}`}
                  </span>
                </>
              ) : (
                <>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 mr-2"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M17.778 8.222c-4.296-4.296-11.26-4.296-15.556 0A1 1 0 01.808 6.808c5.076-5.077 13.308-5.077 18.384 0a1 1 0 01-1.414 1.414zM14.95 11.05a7 7 0 00-9.9 0 1 1 0 01-1.414-1.414 9 9 0 0112.728 0 1 1 0 01-1.414 1.414zM12.12 13.88a3 3 0 00-4.242 0 1 1 0 01-1.415-1.415 5 5 0 017.072 0 1 1 0 01-1.415 1.415zM9 16a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Connect Wallet
                </>
              )}
            </button>
            <div className="md:hidden ml-4">
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="text-white hover:text-blue-200 focus:outline-none"
              >
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  {isMenuOpen ? (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  ) : (
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M4 6h16M4 12h16M4 18h16"
                    />
                  )}
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      {isMenuOpen && (
        <div className="md:hidden bg-blue-700 px-2 pt-2 pb-3 space-y-1 sm:px-3">
          <Link
            to="/"
            className="text-white block px-3 py-2 rounded-md text-base font-heading font-medium hover:bg-blue-600"
          >
            Home
          </Link>
          <Link
            to="/buy"
            className="text-blue-100 block px-3 py-2 rounded-md text-base font-heading font-medium hover:bg-blue-600"
          >
            Buy
          </Link>
          <Link
            to="/sell"
            className="text-blue-100 block px-3 py-2 rounded-md text-base font-heading font-medium hover:bg-blue-600"
          >
            Sell
          </Link>
          <Link
            to="/rent"
            className="text-blue-100 block px-3 py-2 rounded-md text-base font-heading font-medium hover:bg-blue-600"
          >
            Rent
          </Link>
        </div>
      )}
    </nav>
  );
};

export default Navigation;
