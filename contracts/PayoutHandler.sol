// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import { SomniaEventHandler } from "@somnia-chain/reactivity-contracts/contracts/SomniaEventHandler.sol";

/// @title PayoutHandler
/// @notice Somnia Reactivity handler — automatically distributes payouts
///         when a PredictionMarket emits MarketResolved.
/// @dev    IMPORTANT: _onEvent must NOT revert, otherwise Reactivity will
///         keep retrying and burning gas. We use try/catch to ensure safety.

interface IPredictionMarket {
    function distribute(uint256 marketId) external;
}

contract PayoutHandler is SomniaEventHandler {

    IPredictionMarket public immutable market;

    event AutoPayout(uint256 indexed marketId, bool success);

    constructor(address _market) {
        market = IPredictionMarket(_market);
    }

    /// @dev Called by Somnia validators when MarketResolved is emitted.
    ///      Uses try/catch so that a failed distribute() does NOT revert
    ///      the handler — preventing infinite retry loops.
    function _onEvent(
        address /* emitter */,
        bytes32[] calldata eventTopics,
        bytes calldata /* data */
    ) internal override {
        uint256 marketId = uint256(eventTopics[1]);

        // try/catch prevents revert → no infinite retry loop
        try market.distribute(marketId) {
            emit AutoPayout(marketId, true);
        } catch {
            emit AutoPayout(marketId, false);
        }
    }
}
