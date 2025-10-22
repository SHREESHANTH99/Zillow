import { useEffect, useState } from "react";

const Home = ({ home = {}, provider, account, escrow, togglePop }) => {
  const [hasBought, setHasBought] = useState(false);
  const [hasLended, setHasLended] = useState(false);
  const [hasInspected, setHasInspected] = useState(false);
  const [hasSold, setHasSold] = useState(false);
  const [isValidHomeData, setIsValidHomeData] = useState(true);
  const [showContactForm, setShowContactForm] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isImageZoomed, setIsImageZoomed] = useState(false);

  const [buyer, setBuyer] = useState(null);
  const [lender, setLender] = useState(null);
  const [inspector, setInspector] = useState(null);
  const [seller, setSeller] = useState(null);

  const [owner, setOwner] = useState(null);

  const propertyImages = [
    home.image,
    "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800",
    "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800",
  ];

  const fetchDetails = async () => {
    if (!escrow || !home || !home.id) {
      console.log("Missing escrow or home data for fetchDetails");
      return;
    }

    try {
      const buyer = await escrow.buyer(home.id);
      setBuyer(buyer);

      const hasBought = await escrow.approval(home.id, buyer);
      setHasBought(hasBought);

      const seller = await escrow.seller();
      setSeller(seller);

      const hasSold = await escrow.approval(home.id, seller);
      setHasSold(hasSold);

      const lender = await escrow.lender();
      setLender(lender);

      const hasLended = await escrow.approval(home.id, lender);
      setHasLended(hasLended);

      const inspector = await escrow.inspector();
      setInspector(inspector);

      const hasInspected = await escrow.inspectionPassed(home.id);
      setHasInspected(hasInspected);
    } catch (error) {
      console.error("Error in fetchDetails:", error);
    }
  };

  const fetchOwner = async () => {
    if (!escrow || !home || !home.id) {
      console.log("Missing escrow or home data for fetchOwner");
      return;
    }

    try {
      if (await escrow.isListed(home.id)) return;
      const owner = await escrow.buyer(home.id);
      setOwner(owner);
    } catch (error) {
      console.error("Error in fetchOwner:", error);
    }
  };

  const buyHandler = async () => {
    console.log("Buy Handler - Account:", account);
    console.log("Buy Handler - Provider:", provider);
    console.log("Buy Handler - Escrow:", escrow);
    console.log("Buy Handler - Home:", home);
    console.log("Buy Handler - Home ID:", home?.id);

    if (!account) {
      alert("Please connect your wallet to purchase this property");
      return;
    }

    if (!provider) {
      alert("Provider is not available. Please refresh the page.");
      return;
    }

    if (!escrow) {
      alert(
        "Escrow contract is not loaded. Please check your network connection."
      );
      return;
    }

    if (!home?.id) {
      alert("Property data is missing. Please select a property.");
      return;
    }

    try {
      const signer = await provider.getSigner();
      const signerAddress = await signer.getAddress();

      const designatedBuyer = await escrow.buyer(home.id);
      const seller = await escrow.seller();
      const inspector = await escrow.inspector();
      const lender = await escrow.lender();

      console.log("Designated buyer:", designatedBuyer);
      console.log("Seller:", seller);
      console.log("Inspector:", inspector);
      console.log("Lender:", lender);
      console.log("Your account:", signerAddress);

      if (designatedBuyer.toLowerCase() !== signerAddress.toLowerCase()) {
        alert(
          `You are not authorized to buy this property.\n\n` +
            `Designated buyer: ${designatedBuyer}\n` +
            `Your account: ${signerAddress}\n\n` +
            `Please switch to the buyer account in MetaMask.`
        );
        return;
      }

      const escrowAmount = await escrow.escrowAmount(home.id);
      const purchasePrice = await escrow.purchasePrice(home.id);
      console.log("Escrow amount needed:", escrowAmount.toString());
      console.log("Total purchase price:", purchasePrice.toString());

      alert(
        "Step 1: Depositing earnest money...\nClick OK to confirm the transaction in MetaMask."
      );
      let transaction = await escrow
        .connect(signer)
        .depositEarnest(home.id, { value: escrowAmount });
      await transaction.wait();
      console.log("✅ Earnest money deposited!");

      alert("Step 2: Inspector approving the inspection...");
      const inspectorSigner = provider.getSigner(inspector);
      transaction = await escrow
        .connect(inspectorSigner)
        .updateInspectionStatus(home.id, true);
      await transaction.wait();
      console.log("✅ Inspection approved!");

      alert("Step 3: Buyer approving the sale...");
      transaction = await escrow.connect(signer).approveSale(home.id);
      await transaction.wait();
      console.log("✅ Buyer approved!");

      alert("Step 4: Seller approving the sale...");
      const sellerSigner = provider.getSigner(seller);
      transaction = await escrow.connect(sellerSigner).approveSale(home.id);
      await transaction.wait();
      console.log("✅ Seller approved!");

      alert("Step 5: Lender approving the sale and sending funds...");
      const lenderSigner = provider.getSigner(lender);
      transaction = await escrow.connect(lenderSigner).approveSale(home.id);
      await transaction.wait();
      console.log("✅ Lender approved!");

      const remainingAmount = purchasePrice.sub(escrowAmount);
      transaction = await lenderSigner.sendTransaction({
        to: escrow.address,
        value: remainingAmount,
      });
      await transaction.wait();
      console.log("✅ Lender sent remaining funds!");

      alert("Step 6: Finalizing the sale...");
      transaction = await escrow.connect(signer).finalizeSale(home.id);
      await transaction.wait();
      console.log("✅ Sale finalized!");

      setHasBought(true);
      await fetchDetails();
      await fetchOwner();

      alert("🎉 Purchase successful! The property is now yours!");
    } catch (error) {
      console.error("Detailed error in buyHandler:", error);

      if (error.message.includes("Only buyer can call this method")) {
        alert(
          "You are not authorized as the buyer for this property.\n\n" +
            "Please switch to the buyer account in MetaMask."
        );
      } else if (error.message.includes("user rejected")) {
        alert("Transaction was rejected in MetaMask");
      } else if (error.code === "UNPREDICTABLE_GAS_LIMIT") {
        alert(
          "Transaction would fail. Please check:\n- You have enough ETH\n- You're using the correct account\n- The property is still available"
        );
      } else {
        alert("Purchase failed: " + (error.reason || error.message));
      }
    }
  };

  const contactAgentHandler = () => {
    setShowContactForm(!showContactForm);
  };

  const handleContactSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const name = formData.get("name");
    const email = formData.get("email");
    const message = formData.get("message");

    alert(
      `Thank you ${name}! Your message has been sent to the agent. They will contact you at ${email} soon.`
    );
    setShowContactForm(false);
  };

  const inspectHandler = async () => {
    if (!escrow || !home || !home.id || !provider) {
      alert("Please connect your wallet to approve inspection");
      return;
    }

    try {
      const signer = await provider.getSigner();

      const transaction = await escrow
        .connect(signer)
        .updateInspectionStatus(home.id, true);
      await transaction.wait();

      setHasInspected(true);
      alert("Inspection approved successfully!");
    } catch (error) {
      console.error("Error in inspectHandler:", error);
      alert("Inspection approval failed: " + error.message);
    }
  };

  const lendHandler = async () => {
    if (!escrow || !home || !home.id || !provider) {
      alert("Please connect your wallet to approve and lend");
      return;
    }

    try {
      const signer = await provider.getSigner();

      const transaction = await escrow.connect(signer).approveSale(home.id);
      await transaction.wait();

      const lendAmount =
        (await escrow.purchasePrice(home.id)) -
        (await escrow.escrowAmount(home.id));
      await signer.sendTransaction({
        to: escrow.address,
        value: lendAmount.toString(),
        gasLimit: 60000,
      });

      setHasLended(true);
      alert("Lending approved and funds sent successfully!");
    } catch (error) {
      console.error("Error in lendHandler:", error);
      alert("Lending failed: " + error.message);
    }
  };

  const sellHandler = async () => {
    if (!escrow || !home || !home.id || !provider) {
      alert("Please connect your wallet to finalize sale");
      return;
    }

    try {
      const signer = await provider.getSigner();

      let transaction = await escrow.connect(signer).approveSale(home.id);
      await transaction.wait();

      transaction = await escrow.connect(signer).finalizeSale(home.id);
      await transaction.wait();

      setHasSold(true);
      alert("Sale finalized successfully!");
    } catch (error) {
      console.error("Error in sellHandler:", error);
      alert("Sale finalization failed: " + error.message);
    }
  };

  useEffect(() => {
    if (!home || !home.image || !home.attributes) {
      console.error("Home component received invalid home data:", home);
      setIsValidHomeData(false);
      return;
    }

    setIsValidHomeData(true);

    if (escrow) {
      try {
        fetchDetails();
        fetchOwner();
      } catch (error) {
        console.error("Error fetching home details:", error);
      }
    }
  }, [home, escrow, hasSold]);

  const price =
    home.attributes?.find((attr) => attr.trait_type === "Purchase Price")
      ?.value || 0;
  const bedrooms =
    home.attributes?.find((attr) => attr.trait_type === "Bed Rooms")?.value ||
    0;
  const bathrooms =
    home.attributes?.find((attr) => attr.trait_type === "Bathrooms")?.value ||
    0;
  const squareFeet =
    home.attributes?.find((attr) => attr.trait_type === "Square Feet")?.value ||
    0;

  return (
    <>
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40 animate-fadeIn"
        onClick={togglePop}
      ></div>

      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-slideUp">
        <div
          className="bg-white rounded-lg shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto relative"
          onClick={(e) => e.stopPropagation()}
        >
          {!isValidHomeData ? (
            <div className="p-8 text-center">
              <h2 className="text-2xl font-bold text-red-600 mb-4">
                Error: Property details could not be loaded
              </h2>
              <button
                onClick={togglePop}
                className="px-6 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-0">
              <div className="relative bg-gray-100 group">
                <img
                  src={propertyImages[activeImageIndex]}
                  alt={home.name}
                  className={`w-full h-full object-cover min-h-[400px] transition-transform duration-500 ${
                    isImageZoomed ? "scale-110" : "scale-100"
                  }`}
                  onClick={() => setIsImageZoomed(!isImageZoomed)}
                  onError={(e) => {
                    console.log("Image failed to load in Home component");
                    e.target.onerror = null;
                    e.target.src =
                      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3";
                  }}
                />

                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  {propertyImages.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setActiveImageIndex(index);
                        setIsImageZoomed(false);
                      }}
                      className={`w-3 h-3 rounded-full transition-all ${
                        index === activeImageIndex
                          ? "bg-white w-8"
                          : "bg-white/50 hover:bg-white/75"
                      }`}
                    />
                  ))}
                </div>

                {activeImageIndex > 0 && (
                  <button
                    onClick={() => setActiveImageIndex(activeImageIndex - 1)}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>
                )}

                {activeImageIndex < propertyImages.length - 1 && (
                  <button
                    onClick={() => setActiveImageIndex(activeImageIndex + 1)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white p-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                )}
              </div>

              <div className="p-8 relative">
                <button
                  onClick={togglePop}
                  className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                  aria-label="Close"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-6 w-6 text-gray-600"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>

                <h1 className="text-3xl font-bold text-gray-900 mb-2 pr-8">
                  {home.name}
                </h1>

                <p className="text-lg text-gray-700 mb-2">
                  <span className="font-semibold">{bedrooms}</span> bds |{" "}
                  <span className="font-semibold">{bathrooms}</span> ba |{" "}
                  <span className="font-semibold">{squareFeet}</span> sqft
                </p>

                <p className="text-gray-600 mb-6">
                  {home.address || "Address not available"}
                </p>

                <h2 className="text-4xl font-bold text-gray-900 mb-6">
                  {price} ETH
                </h2>

                {owner ? (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                    <p className="text-green-800 font-medium">
                      Owned by {owner.slice(0, 6) + "..." + owner.slice(38, 42)}
                    </p>
                  </div>
                ) : (
                  <div className="mb-6">
                    <div className="flex gap-3 mb-4">
                      {account === inspector ? (
                        <button
                          onClick={inspectHandler}
                          disabled={hasInspected}
                          className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2 shadow-lg"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                              clipRule="evenodd"
                            />
                          </svg>
                          {hasInspected
                            ? "✓ Inspection Approved"
                            : "Approve Inspection"}
                        </button>
                      ) : account === lender ? (
                        <button
                          onClick={lendHandler}
                          disabled={hasLended}
                          className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Approve & Lend
                        </button>
                      ) : account === seller ? (
                        <button
                          onClick={sellHandler}
                          disabled={hasSold}
                          className="flex-1 bg-indigo-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Approve & Sell
                        </button>
                      ) : (
                        <button
                          onClick={buyHandler}
                          disabled={hasBought}
                          className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transform hover:scale-105 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2 shadow-lg"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path d="M8 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM15 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z" />
                            <path d="M3 4a1 1 0 00-1 1v10a1 1 0 001 1h1.05a2.5 2.5 0 014.9 0H10a1 1 0 001-1V5a1 1 0 00-1-1H3zM14 7a1 1 0 00-1 1v6.05A2.5 2.5 0 0115.95 16H17a1 1 0 001-1v-5a1 1 0 00-.293-.707l-2-2A1 1 0 0015 7h-1z" />
                          </svg>
                          {hasBought ? "✓ Purchased" : "Buy Property"}
                        </button>
                      )}

                      <button
                        onClick={contactAgentHandler}
                        className="flex-1 border-2 border-indigo-300 text-indigo-700 py-3 px-6 rounded-xl font-semibold hover:bg-indigo-50 hover:border-indigo-400 transform hover:scale-105 transition-all duration-200 flex items-center justify-center gap-2"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5 w-5"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                          <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
                        </svg>
                        Contact Agent
                      </button>
                    </div>

                    {showContactForm && (
                      <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-6 rounded-xl border-2 border-indigo-200 animate-slideUp shadow-inner">
                        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-5 w-5 text-indigo-600"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z"
                              clipRule="evenodd"
                            />
                          </svg>
                          Contact the Agent
                        </h3>
                        <form onSubmit={handleContactSubmit}>
                          <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                              Your Name
                            </label>
                            <input
                              type="text"
                              name="name"
                              placeholder="John Doe"
                              required
                              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            />
                          </div>
                          <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                              Your Email
                            </label>
                            <input
                              type="email"
                              name="email"
                              placeholder="john@example.com"
                              required
                              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                            />
                          </div>
                          <div className="mb-4">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                              Your Message
                            </label>
                            <textarea
                              name="message"
                              placeholder="I'm interested in this property..."
                              rows="4"
                              required
                              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all resize-none"
                            ></textarea>
                          </div>
                          <div className="flex gap-3">
                            <button
                              type="submit"
                              className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-indigo-700 hover:to-purple-700 transform hover:scale-105 transition-all duration-200 shadow-lg flex items-center justify-center gap-2"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5"
                                viewBox="0 0 20 20"
                                fill="currentColor"
                              >
                                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                              </svg>
                              Send Message
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowContactForm(false)}
                              className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-xl font-semibold hover:bg-gray-200 transform hover:scale-105 transition-all duration-200"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      </div>
                    )}
                  </div>
                )}

                <hr className="my-6 border-gray-200" />

                <div className="mb-6">
                  <h2 className="text-xl font-bold text-gray-900 mb-3">
                    Overview
                  </h2>
                  <p className="text-gray-700 leading-relaxed">
                    {home.description || "No description available"}
                  </p>
                </div>

                <hr className="my-6 border-gray-200" />

                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-4">
                    Facts and features
                  </h2>
                  <ul className="space-y-2">
                    {home.attributes &&
                      home.attributes.map((attribute, index) => (
                        <li
                          key={index}
                          className="flex justify-between py-2 border-b border-gray-100 last:border-0"
                        >
                          <span className="font-semibold text-gray-700">
                            {attribute.trait_type}
                          </span>
                          <span className="text-gray-600">
                            {attribute.value}
                          </span>
                        </li>
                      ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Home;
