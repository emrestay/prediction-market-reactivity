// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// @title PredictionMarket
/// @notice Simple Yes/No prediction market — Somnia Reactivity docs example
/// @dev Markets are created, users bet, creator resolves.
///      Payout distribution is triggered automatically by PayoutHandler via Reactivity.
contract PredictionMarket {

    // ──────────────────────────── Types ────────────────────────────

    struct Market {
        string  question;
        address creator;
        uint256 totalYes;
        uint256 totalNo;
        bool    resolved;
        bool    outcome;     // true = Yes wins, false = No wins
        bool    distributed;
    }

    struct Bet {
        uint256 amount;
        bool    isYes;
    }

    // ──────────────────────────── State ────────────────────────────

    uint256 public nextMarketId;

    mapping(uint256 => Market)                markets;
    mapping(uint256 => mapping(address => Bet)) bets;
    mapping(uint256 => address[])             bettorList;

    // ──────────────────────────── Events ───────────────────────────

    event MarketCreated(uint256 indexed marketId, address indexed creator, string question);
    event BetPlaced(uint256 indexed marketId, address indexed bettor, bool isYes, uint256 amount);
    event MarketResolved(uint256 indexed marketId, bool outcome);
    event PayoutSent(uint256 indexed marketId, address indexed winner, uint256 amount);

    // ──────────────────────────── Market lifecycle ─────────────────

    /// @notice Create a new Yes/No market
    function createMarket(string calldata question) external returns (uint256 marketId) {
        marketId = nextMarketId++;
        markets[marketId].question = question;
        markets[marketId].creator  = msg.sender;
        emit MarketCreated(marketId, msg.sender, question);
    }

    /// @notice Place a bet on a market (send STT as value)
    function bet(uint256 marketId, bool isYes) external payable {
        Market storage m = markets[marketId];
        require(!m.resolved,                       "Market already resolved");
        require(msg.value > 0,                     "Must send STT to bet");
        require(bets[marketId][msg.sender].amount == 0, "Already placed a bet");

        bets[marketId][msg.sender] = Bet(msg.value, isYes);
        bettorList[marketId].push(msg.sender);

        if (isYes) m.totalYes += msg.value;
        else       m.totalNo  += msg.value;

        emit BetPlaced(marketId, msg.sender, isYes, msg.value);
    }

    /// @notice Creator resolves the market — emits MarketResolved
    ///         PayoutHandler will react to this event and call distribute()
    function resolve(uint256 marketId, bool outcome) external {
        Market storage m = markets[marketId];
        require(msg.sender == m.creator, "Only creator can resolve");
        require(!m.resolved,             "Already resolved");

        m.resolved = true;
        m.outcome  = outcome;

        emit MarketResolved(marketId, outcome);
        // ↑ PayoutHandler picks this up via Reactivity and calls distribute()
    }

    /// @notice Distribute winnings to correct bettors
    /// @dev    Called automatically by PayoutHandler via Reactivity,
    ///         but can also be called manually as a fallback.
    function distribute(uint256 marketId) external {
        Market storage m = markets[marketId];
        require(m.resolved,     "Not resolved yet");
        require(!m.distributed, "Already distributed");
        m.distributed = true;

        uint256 pool        = m.totalYes + m.totalNo;
        uint256 winningPool = m.outcome ? m.totalYes : m.totalNo;
        if (winningPool == 0) return;

        address[] storage list = bettorList[marketId];
        for (uint256 i = 0; i < list.length; i++) {
            Bet storage b = bets[marketId][list[i]];
            if (b.isYes == m.outcome) {
                uint256 payout = (b.amount * pool) / winningPool;
                (bool ok, ) = list[i].call{value: payout}("");
                if (ok) emit PayoutSent(marketId, list[i], payout);
            }
        }
    }

    // ──────────────────────────── Views ────────────────────────────

    function getMarket(uint256 marketId) external view returns (
        string memory question, address creator,
        uint256 totalYes, uint256 totalNo,
        bool resolved, bool outcome, bool distributed
    ) {
        Market storage m = markets[marketId];
        return (m.question, m.creator, m.totalYes, m.totalNo, m.resolved, m.outcome, m.distributed);
    }

    function getBet(uint256 marketId, address user) external view returns (uint256 amount, bool isYes) {
        Bet storage b = bets[marketId][user];
        return (b.amount, b.isYes);
    }
}
