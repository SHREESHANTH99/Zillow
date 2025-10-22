const { expect } = require("chai");
const { ethers } = require("hardhat");

const tokens = (n) => {
  return ethers.utils.parseUnits(n.toString(), "ether");
};

describe("Escrow", () => {
  let buyer, seller, inspector, lender;
  let realEstate, escrow;
  beforeEach(async () => {
    [buyer, seller, inspector, lender] = await ethers.getSigners();
    const RealEstate = await ethers.getContractFactory("RealEstate");
    realEstate = await RealEstate.deploy();
    let transaction = await realEstate
      .connect(seller)
      .mint(
        "https://ipfs.io/ipfs/QmTudSYeM7mz3PkYEWXWqPjomRPHogcMFSq7XAvsvsgAPS"
      );
    await transaction.wait();
    const Escrow = await ethers.getContractFactory("Escrow");
    escrow = await Escrow.deploy(
      realEstate.address,
      lender.address,
      seller.address,
      inspector.address
    );
    transaction = await realEstate.connect(seller).approve(escrow.address, 1);
    await transaction.wait();
    transaction = await escrow
      .connect(seller)
      .list(1, tokens(1), buyer.address, tokens(0.1));
    await transaction.wait();
  });
  describe("Deployment", () => {
    it("Returns the NFT address", async () => {
      expect(await escrow.nftAddress()).to.equal(realEstate.address);
    });
    it("Returns the seller address", async () => {
      expect(await escrow.seller()).to.equal(seller.address);
    });
    it("Returns the inspector address", async () => {
      expect(await escrow.inspector()).to.equal(inspector.address);
    });
    it("Returns the lender address", async () => {
      expect(await escrow.lender()).to.equal(lender.address);
    });
  });
  describe("Listing", () => {
    it("Updates as Listed", async () => {
      expect(await escrow.isListed(1)).to.equal(true);
    });
    it("Updates ownership", async () => {
      expect(await realEstate.ownerOf(1)).to.equal(escrow.address);
    });
    it("Returns buyer", async () => {
      expect(await escrow.buyer(1)).to.equal(buyer.address);
    });
    it("Returns escrow amount", async () => {
      expect(await escrow.escrowAmount(1)).to.equal(tokens(0.1));
    });
  });
  describe("Deposits", () => {
    it("Updates contract balance", async () => {
      const transaction = await escrow
        .connect(buyer)
        .depositEarnest(1, { value: tokens(0.1) });
      await transaction.wait();
      expect(await ethers.provider.getBalance(escrow.address)).to.equal(
        tokens(0.1)
      );
    });
  });
  describe("Inspection", () => {
    it("Updates inspection status", async () => {
      const transaction = await escrow
        .connect(inspector)
        .updateInspectionStatus(1, true);
      await transaction.wait();
      expect(await escrow.inspectionPassed(1)).to.equal(true);
    });
  });
  describe("Approval", () => {
    it("Updates approval status", async () => {
      let transaction = await escrow.connect(buyer).approveSale(1);
      await transaction.wait();
      expect(await escrow.approval(1, buyer.address)).to.equal(true);
      transaction = await escrow.connect(seller).approveSale(1);
      await transaction.wait();
      expect(await escrow.approval(1, seller.address)).to.equal(true);
      transaction = await escrow.connect(lender).approveSale(1);
      await transaction.wait();
      expect(await escrow.approval(1, lender.address)).to.equal(true);
    });
  });
  describe("Sale", () => {
    beforeEach(async () => {
      let transaction = await escrow
        .connect(buyer)
        .depositEarnest(1, { value: tokens(0.1) });
      await transaction.wait();
      transaction = await escrow
        .connect(inspector)
        .updateInspectionStatus(1, true);
      await transaction.wait();
      transaction = await escrow.connect(buyer).approveSale(1);
      await transaction.wait();
      transaction = await escrow.connect(seller).approveSale(1);
      await transaction.wait();
      transaction = await escrow.connect(lender).approveSale(1);
      await transaction.wait();

      await lender.sendTransaction({
        to: escrow.address,
        value: tokens(0.9),
      });
      transaction = await escrow.finalizeSale(1);
      await transaction.wait();
    });
    it("Updates ownership", async () => {
      expect(await realEstate.ownerOf(1)).to.equal(buyer.address);
    });

    it("Updates balance", async () => {
      expect(await ethers.provider.getBalance(escrow.address)).to.equal(0);
    });
  });
});
