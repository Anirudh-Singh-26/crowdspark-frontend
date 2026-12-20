export default function CampaignExtrasEditor({
  rewardTiers,
  onRewardTiersChange,
  milestones,
  onMilestonesChange,
  isEdit = false,
}) {
  const addTier = () => {
    if (rewardTiers.length >= 10) return;
    onRewardTiersChange([
      ...rewardTiers,
      {
        title: "",
        amount: "",
        maxBackers: "",
        description: "",
        perksText: "",
        claimedCount: 0,
      },
    ]);
  };

  const updateTier = (index, field, value) => {
    onRewardTiersChange(
      rewardTiers.map((tier, idx) =>
        idx === index ? { ...tier, [field]: value } : tier
      )
    );
  };

  const removeTier = (index) => {
    onRewardTiersChange(rewardTiers.filter((_, idx) => idx !== index));
  };

  const addMilestone = () => {
    if (milestones.length >= 12) return;
    onMilestonesChange([
      ...milestones,
      {
        title: "",
        targetAmount: "",
        description: "",
        completed: false,
      },
    ]);
  };

  const updateMilestone = (index, field, value) => {
    onMilestonesChange(
      milestones.map((m, idx) => (idx === index ? { ...m, [field]: value } : m))
    );
  };

  const removeMilestone = (index) => {
    onMilestonesChange(milestones.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-6 pt-4 border-t border-gray-200">
      {/* Reward Tiers */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Reward Tiers <span className="text-gray-400 font-normal">(optional)</span>
            </h3>
            <p className="text-xs text-gray-500">
              Offer structured perks for supporters contributing above a minimum amount.
            </p>
          </div>
          <button
            type="button"
            onClick={addTier}
            disabled={rewardTiers.length >= 10}
            className="px-3 py-1.5 rounded-lg border border-green-200 bg-green-50 hover:bg-green-100 disabled:opacity-50 text-xs font-semibold text-green-800 transition-colors cursor-pointer"
          >
            + Add Tier
          </button>
        </div>

        {rewardTiers.length > 0 && (
          <div className="space-y-3">
            {rewardTiers.map((tier, idx) => {
              const claimed = Number(tier.claimedCount) || 0;
              return (
                <div
                  key={tier._id || `tier-${idx}`}
                  className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                      Tier {idx + 1}
                      {claimed > 0 ? ` · ${claimed} claimed` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeTier(idx)}
                      disabled={claimed > 0}
                      title={
                        claimed > 0
                          ? "Tiers with existing claims cannot be removed"
                          : "Remove tier"
                      }
                      className="text-xs font-medium text-red-600 hover:underline disabled:text-gray-400 disabled:no-underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={tier.title}
                      maxLength={80}
                      onChange={(e) => updateTier(idx, "title", e.target.value)}
                      placeholder="Tier title (e.g. Early Backer)"
                      className="sm:col-span-1 px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600"
                    />
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={tier.amount}
                      onChange={(e) => updateTier(idx, "amount", e.target.value)}
                      placeholder="Min amount (₹)"
                      className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600"
                    />
                    <input
                      type="number"
                      min={Math.max(claimed, 1)}
                      step="1"
                      value={tier.maxBackers}
                      onChange={(e) =>
                        updateTier(idx, "maxBackers", e.target.value)
                      }
                      placeholder="Max backers (optional)"
                      className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600"
                    />
                  </div>

                  <input
                    type="text"
                    value={tier.description}
                    maxLength={300}
                    onChange={(e) =>
                      updateTier(idx, "description", e.target.value)
                    }
                    placeholder="Short description of what backers receive"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600"
                  />

                  <textarea
                    rows="2"
                    value={tier.perksText}
                    onChange={(e) => updateTier(idx, "perksText", e.target.value)}
                    placeholder="Perks (one per line, up to 6)"
                    className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 resize-y focus:border-green-600"
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Funding Milestones */}
      <section className="space-y-3 pt-4 border-t border-gray-200">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Funding Milestones{" "}
              <span className="text-gray-400 font-normal">(optional)</span>
            </h3>
            <p className="text-xs text-gray-500">
              Break your goal into concrete checkpoints backers can track.
            </p>
          </div>
          <button
            type="button"
            onClick={addMilestone}
            disabled={milestones.length >= 12}
            className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-50 text-xs font-semibold text-gray-800 transition-colors cursor-pointer"
          >
            + Add Milestone
          </button>
        </div>

        {milestones.length > 0 && (
          <div className="space-y-3">
            {milestones.map((m, idx) => (
              <div
                key={m._id || `milestone-${idx}`}
                className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                    Milestone {idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeMilestone(idx)}
                    className="text-xs font-medium text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={m.title}
                    maxLength={100}
                    onChange={(e) =>
                      updateMilestone(idx, "title", e.target.value)
                    }
                    placeholder="Milestone title"
                    className="sm:col-span-2 px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600"
                  />
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={m.targetAmount}
                    onChange={(e) =>
                      updateMilestone(idx, "targetAmount", e.target.value)
                    }
                    placeholder="Target (₹)"
                    className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600"
                  />
                </div>

                <input
                  type="text"
                  value={m.description}
                  maxLength={300}
                  onChange={(e) =>
                    updateMilestone(idx, "description", e.target.value)
                  }
                  placeholder="What will this funding unlock?"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-sm text-gray-900 focus:border-green-600"
                />

                {isEdit && (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(m.completed)}
                      onChange={(e) =>
                        updateMilestone(idx, "completed", e.target.checked)
                      }
                      className="rounded border-gray-300 text-green-600 focus:ring-green-600"
                    />
                    <span>Mark milestone completed</span>
                  </label>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

