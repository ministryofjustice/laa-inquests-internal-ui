import { strict as assert } from "assert";
import { ClaimDetailSchema } from "#src/adaptors/models/claims/claim.schema.js";

const baseClaim = {
  claimReference: "INQC-0010-0010",
  claimTypeId: "PAYMENT_ON_ACCOUNT",
  submissionDate: "2026-08-11T12:52:29.677Z",
  totalProfitCostNet: "1000.00",
  totalProfitCostGross: "1200.00",
  totalProfitCostVatZero: null,
  totalAmount: "1200.00",
  totalFundsRemainingAfterClaim: "8800.00",
  poaTypeId: "PROFIT_COST",
  statusId: "SUBMITTED",
};

describe("ClaimDetailSchema", () => {
  it("parses a rejected claim with reason code and justification objects", () => {
    const claim = {
      ...baseClaim,
      claimDecision: {
        claimDecisionId: 1,
        decision: "REJECT",
        decisionReasons: [
          { reasonCode: "MANUAL_REJECTION", justification: "reject" },
        ],
      },
    };

    const result = ClaimDetailSchema.parse(claim);

    assert.deepEqual(result.claimDecision?.decisionReasons, [
      { reasonCode: "MANUAL_REJECTION", justification: "reject" },
    ]);
  });

  it("defaults decisionReasons to an empty array when omitted", () => {
    const claim = {
      ...baseClaim,
      claimDecision: {
        claimDecisionId: 2,
        decision: "PENDING",
      },
    };

    const result = ClaimDetailSchema.parse(claim);

    assert.deepEqual(result.claimDecision?.decisionReasons, []);
  });

  it("accepts non-REJECT decisions with empty decisionReasons", () => {
    const claim = {
      ...baseClaim,
      claimDecision: {
        claimDecisionId: 3,
        decision: "GRANT",
        decisionReasons: [],
      },
    };

    const result = ClaimDetailSchema.parse(claim);

    assert.equal(result.claimDecision?.decision, "GRANT");
    assert.deepEqual(result.claimDecision?.decisionReasons, []);
  });

  it("accepts a decision reason with null justification (e.g. auto-rejection)", () => {
    const claim = {
      ...baseClaim,
      claimDecision: {
        claimDecisionId: 6,
        decision: "REJECT",
        decisionReasons: [
          { reasonCode: "AUTO_REJECTION", justification: null },
        ],
      },
    };

    const result = ClaimDetailSchema.parse(claim);

    assert.deepEqual(result.claimDecision?.decisionReasons, [
      { reasonCode: "AUTO_REJECTION", justification: null },
    ]);
  });

  it("accepts a string number of instructed counsel", () => {
    const result = ClaimDetailSchema.parse({
      ...baseClaim,
      numberOfCounselInstructed: "1",
    });

    assert.equal(result.numberOfCounselInstructed, "1");
  });

  it("keeps lastWorkingDate when it is present as a string", () => {
    const result = ClaimDetailSchema.parse({
      ...baseClaim,
      lastWorkingDate: "2026-05-02",
    });

    assert.equal(result.lastWorkingDate, "2026-05-02");
  });

  it("accepts a null or absent lastWorkingDate", () => {
    assert.equal(
      ClaimDetailSchema.parse({ ...baseClaim, lastWorkingDate: null })
        .lastWorkingDate,
      null,
    );
    assert.equal(ClaimDetailSchema.parse(baseClaim).lastWorkingDate, undefined);
  });

  it("rejects a decision reason missing justification", () => {
    const claim = {
      ...baseClaim,
      claimDecision: {
        claimDecisionId: 4,
        decision: "REJECT",
        decisionReasons: [{ reasonCode: "MANUAL_REJECTION" }],
      },
    };

    const result = ClaimDetailSchema.safeParse(claim);

    assert.equal(result.success, false);
  });

  it("rejects a decision reason missing reasonCode", () => {
    const claim = {
      ...baseClaim,
      claimDecision: {
        claimDecisionId: 5,
        decision: "REJECT",
        decisionReasons: [{ justification: "reject" }],
      },
    };

    const result = ClaimDetailSchema.safeParse(claim);

    assert.equal(result.success, false);
  });
});
