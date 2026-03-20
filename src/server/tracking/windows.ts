export type TrackingCadence = {
    frequencyMinutes: number;
    label: 'EARLY_HIGH_FREQUENCY' | 'ACTIVE_REDUCED_FREQUENCY' | 'POST_CAMPAIGN_MONITORING' | 'MONITORING_ENDED';
};

export function getTrackingCadence(input: {
    submittedAt: Date;
    campaignEndsAt: Date | null;
    now: Date;
}): TrackingCadence {
    const sinceSubmissionMs = input.now.getTime() - input.submittedAt.getTime();
    const sinceSubmissionHours = sinceSubmissionMs / (1000 * 60 * 60);

    if (sinceSubmissionHours <= 48) {
        return {
            frequencyMinutes: 30,
            label: 'EARLY_HIGH_FREQUENCY',
        };
    }

    if (!input.campaignEndsAt || input.now < input.campaignEndsAt) {
        return {
            frequencyMinutes: 6 * 60,
            label: 'ACTIVE_REDUCED_FREQUENCY',
        };
    }

    const sinceEndMs = input.now.getTime() - input.campaignEndsAt.getTime();
    const sinceEndDays = sinceEndMs / (1000 * 60 * 60 * 24);

    if (sinceEndDays <= 14) {
        return {
            frequencyMinutes: 24 * 60,
            label: 'POST_CAMPAIGN_MONITORING',
        };
    }

    return {
        frequencyMinutes: 0,
        label: 'MONITORING_ENDED',
    };
}

export function calculateNextTrackingRun(input: {
    submittedAt: Date;
    campaignEndsAt: Date | null;
    now: Date;
}): Date | null {
    const cadence = getTrackingCadence(input);
    if (cadence.label === 'MONITORING_ENDED') {
        return null;
    }

    return new Date(input.now.getTime() + cadence.frequencyMinutes * 60 * 1000);
}
