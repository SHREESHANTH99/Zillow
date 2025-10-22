import React from "react";
import { useEffect, useState } from "react";
import { ethers } from "ethers";
import RealEstate from "./abis/RealEstate.json";
import Escrow from "./abis/Escrow.json";
import config from "../src/config.json";
import { BrowserRouter as Router } from "react-router-dom";
import Navigation from "./components/Navigation";
import Search from "./components/Search";
import Home from "./components/Home";

function App() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [escrow, setEscrow] = useState(null);
  const [homes, setHomes] = useState([]);
  const [home, setHome] = useState({});
  const [loading, setLoading] = useState(true);
  const [toggle, setToggle] = useState(false);
  const loadBlockchainData = async () => {
    try {
      if (!window.ethereum) {
        console.log(
          "No Ethereum provider detected - skipping blockchain data loading"
        );
        return;
      }

      const provider = new ethers.providers.Web3Provider(window.ethereum);
      setProvider(provider);

      try {
        const network = await provider.getNetwork();
        console.log("Connected to network:", network.chainId, network.name);

        if (!config[network.chainId]) {
          console.error(
            `Network ${network.chainId} (${network.name}) is not configured!`
          );
          console.log("Available networks in config:", Object.keys(config));
          alert(
            `Please switch MetaMask to Hardhat Local Network (Chain ID: 31337).\nYou are currently connected to: ${network.name} (Chain ID: ${network.chainId})`
          );
          return;
        }

        const realEstate = new ethers.Contract(
          config[network.chainId].realEstate.address,
          RealEstate,
          provider
        );

        const escrow = new ethers.Contract(
          config[network.chainId].escrow.address,
          Escrow,
          provider
        );
        setEscrow(escrow);
        window.ethereum.on("accountsChanged", async () => {
          const accounts = await window.ethereum.request({
            method: "eth_requestAccounts",
          });
          const account = ethers.utils.getAddress(accounts[0]);
          setAccount(account);
        });

        try {
          const totalSupply = await realEstate.totalSupply();
          console.log(`Total NFT supply: ${totalSupply}`);

          if (totalSupply > 0) {
            const blockchainHomes = [];
            for (let i = 1; i <= totalSupply; i++) {
              try {
                const uri = await realEstate.tokenURI(i);
                console.log(`Token ${i} URI: ${uri}`);
                const response = await fetch(uri);
                if (response.ok) {
                  const metadata = await response.json();
                  blockchainHomes.push(metadata);
                }
              } catch (tokenError) {
                console.log(
                  `Failed to load token ${i} from blockchain:`,
                  tokenError
                );
              }
            }

            if (blockchainHomes.length > 0) {
              console.log("Successfully loaded homes from blockchain");
              setHomes(blockchainHomes);
            }
          }
        } catch (supplyError) {
          console.error("Error getting total supply:", supplyError);
        }
      } catch (contractError) {
        console.error("Error with contracts:", contractError);
      }
    } catch (error) {
      console.error("Error loading blockchain data:", error);
    }
  };
  const loadMetadataFromFiles = async () => {
    setLoading(true);
    try {
      const metadataHomes = [];

      for (let i = 1; i <= 3; i++) {
        try {
          const metadataPath = `${process.env.PUBLIC_URL}/metadata/${i}.json`;
          console.log(`Fetching metadata from: ${metadataPath}`);

          const response = await fetch(metadataPath);

          if (!response.ok) {
            throw new Error(
              `Failed to fetch metadata ${i} (status: ${response.status})`
            );
          }

          const metadata = await response.json();
          console.log(
            `Successfully loaded metadata for property ${i}:`,
            metadata
          );
          metadataHomes.push(metadata);
        } catch (err) {
          console.error(`Error loading metadata for property ${i}:`, err);
        }
      }

      if (metadataHomes.length > 0) {
        console.log("Setting homes from metadata files:", metadataHomes);
        setHomes(metadataHomes);
      } else {
        console.error("Failed to load any metadata files");
      }
    } catch (error) {
      console.error("Error in loadMetadataFromFiles:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetadataFromFiles();
    loadBlockchainData();

    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners("accountsChanged");
      }
    };
  }, []);

  const toggleProp = (selectedHome) => {
    if (selectedHome && selectedHome.image && selectedHome.attributes) {
      console.log("Toggling property:", selectedHome.name);
      setHome(selectedHome);
      setToggle(!toggle);
    } else {
      console.error("Invalid home data:", selectedHome);
    }
  };

  return (
    <Router>
      <Navigation account={account} setAccount={setAccount} />
      <Search />
      <div className="min-h-screen bg-gray-100">
        <div className="max-w-5xl mx-auto px-8 py-8">
          <h3 className="text-4xl font-display text-center font-semibold">
            Homes For You
          </h3>
          <hr className="my-4 bg-black max-w-xs mx-auto" />
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
            {loading ? (
              <>
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-xl shadow-lg overflow-hidden animate-pulse"
                  >
                    <div className="h-56 bg-gradient-to-r from-indigo-200 to-purple-200"></div>
                    <div className="p-5">
                      <div className="h-8 bg-gradient-to-r from-indigo-200 to-purple-200 rounded-lg mb-3 w-2/3"></div>
                      <div className="h-4 bg-gray-200 rounded-lg mb-2 w-full"></div>
                      <div className="h-4 bg-gray-200 rounded-lg w-3/4"></div>
                    </div>
                  </div>
                ))}
              </>
            ) : homes.length > 0 ? (
              homes.map((home, index) => {
                const price =
                  home.attributes.find(
                    (attr) => attr.trait_type === "Purchase Price"
                  )?.value || 0;
                const bedrooms =
                  home.attributes.find(
                    (attr) => attr.trait_type === "Bed Rooms"
                  )?.value || 0;
                const bathrooms =
                  home.attributes.find(
                    (attr) => attr.trait_type === "Bathrooms"
                  )?.value || 0;
                const squareFeet =
                  home.attributes.find(
                    (attr) => attr.trait_type === "Square Feet"
                  )?.value || 0;

                const fallbackImages = [
                  "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2340&q=80",
                  "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2350&q=80",
                  "https://images.unsplash.com/photo-1575517111839-3a3843ee7f5d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=2340&q=80",
                ];

                const imageToUse = home.image;

                return (
                  <div
                    key={index}
                    className="property-card bg-white rounded-xl shadow-lg overflow-hidden transform hover:scale-105 hover:shadow-2xl transition-all duration-300 cursor-pointer group"
                    onClick={() => toggleProp(home)}
                  >
                    <div className="relative flex justify-center items-center h-56 overflow-hidden">
                      <img
                        src={imageToUse}
                        alt={home.name}
                        className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-110"
                        loading="eager"
                        onError={(e) => {
                          console.log(
                            `Image failed to load: ${imageToUse}, using fallback`
                          );
                          e.target.onerror = null;
                          e.target.src =
                            fallbackImages[index % fallbackImages.length];
                        }}
                      />
                      <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-sm font-bold text-indigo-600 whitespace-nowrap">
                          View Details
                        </span>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-white text-sm font-medium truncate">
                          {home.name}
                        </p>
                      </div>
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent truncate flex-1 mr-2">
                          {price} ETH
                        </h4>
                        <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-1 rounded-full flex-shrink-0">
                          #{home.id}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 mb-3 text-xs text-gray-600">
                        <div className="flex items-center gap-1 bg-indigo-50 px-2 py-1.5 rounded-lg">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 text-indigo-500 flex-shrink-0"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
                          </svg>
                          <span className="font-semibold text-gray-700">
                            {bedrooms}
                          </span>
                          <span className="text-gray-500">bd</span>
                        </div>
                        <div className="flex items-center gap-1 bg-purple-50 px-2 py-1.5 rounded-lg">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 text-purple-500 flex-shrink-0"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v3.586L7.707 9.293a1 1 0 00-1.414 1.414l3 3a1 1 0 001.414 0l3-3a1 1 0 00-1.414-1.414L11 10.586V7z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="font-semibold text-gray-700">
                            {bathrooms}
                          </span>
                          <span className="text-gray-500">ba</span>
                        </div>
                        <div className="flex items-center gap-1 bg-pink-50 px-2 py-1.5 rounded-lg">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 text-pink-500 flex-shrink-0"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <span className="font-semibold text-gray-700">
                            {squareFeet}
                          </span>
                        </div>
                      </div>

                      <p
                        className="text-gray-600 text-sm line-clamp-2 leading-relaxed"
                        title={home.address}
                      >
                        {home.address}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-3 text-center py-10">
                <h4 className="text-xl text-gray-600">
                  No properties found. Please check your metadata files or
                  blockchain connection.
                </h4>
              </div>
            )}
          </div>
          {toggle && (
            <Home
              home={home}
              provider={provider}
              account={account}
              escrow={escrow}
              togglePop={() => setToggle(false)}
            />
          )}
        </div>
      </div>
    </Router>
  );
}

export default App;
