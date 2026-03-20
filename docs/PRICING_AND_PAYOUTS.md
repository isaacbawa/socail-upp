# Campaign Pricing & Distributor Payout System

## Overview

This document outlines the complete implementation of:
1. **Facebook Channel Support** - Added to supported distribution platforms
2. **Pricing Tiers for Big Creators** - Three-tier pricing model with optional add-ons
3. **Distributor Payout System** - View-based incentive structure for content distributors

---

## 1. Facebook Channel Support

### What's Added
- **Facebook** is now available as a distribution channel alongside:
  - TikTok
  - Instagram
  - YouTube Shorts

### Implementation Details
- Added `FACEBOOK` to the `platform` enum in the database schema
- Updated validation schemas to accept `FACEBOOK` as a valid platform
- All existing APIs that handle platforms now support Facebook

### Usage
When creating or configuring campaigns, creators can now select Facebook as one of the allowed platforms for distributors to post content.

---

## 2. Campaign Pricing Tiers

### Three-Tier Pricing Model

#### Tier 1: Starter (GH₵100)
- **Max Creators:** 25
- **Duration:** 7 days
- **Features:**
  - Basic analytics
  - Up to 25 small creators
- **Use Case:** Small campaigns, quick promotion

#### Tier 2: Professional (GH₵200)
- **Max Creators:** 75
- **Duration:** 14 days
- **Features:**
  - Up to 75 creators
  - Priority visibility (shows higher in feed)
  - Advanced analytics (Posts, Estimated views)
- **Use Case:** Medium campaigns, wider reach

#### Tier 3: Enterprise (GH₵300)
- **Max Creators:** 150
- **Duration:** 30 days
- **Features:**
  - Up to 150 creators
  - Priority + "Featured campaign" badge
  - Early access to top creators
  - Full analytics
- **Use Case:** Large campaigns, maximum exposure

### Optional Add-ons

Creators can add boosts to increase visibility to more creators on the platform:

#### Light Boost (GH₵50)
- 20% increase in visibility multiplier
- Good for minor visibility increase

#### Medium Boost (GH₵75)
- 50% increase in visibility multiplier
- Better for significant reach expansion

#### Aggressive Boost (GH₵100)
- 100% increase in visibility multiplier
- Maximum visibility to attract more creators

### Database Schema

Campaigns now include:
```sql
pricing_tier pricing_tier -- TIER_1, TIER_2, or TIER_3
selected_add_ons JSONB -- Array of add-on IDs
payout_rate_per_thousand_views INTEGER -- GH₵ per 1000 views
```

### API Usage

#### Get Available Pricing Options
```
GET /api/pricing
```

Response:
```json
{
  "data": {
    "pricingTiers": [
      {
        "id": "TIER_1",
        "name": "Starter",
        "priceGHS": 100,
        "maxCreators": 25,
        "durationDays": 7,
        "features": ["Basic analytics", "Up to 25 small creators"]
      },
      ...
    ],
    "addOns": [
      {
        "id": "LIGHT_BOOST",
        "name": "Light Boost",
        "priceGHS": 50,
        "description": "Boost visibility to more creators on the platform",
        "multiplier": 1.2
      },
      ...
    ],
    "channels": ["TIKTOK", "INSTAGRAM", "YOUTUBE_SHORTS", "FACEBOOK"],
    "payoutConfig": {
      "minimumRatePerThousandViews": 5,
      "maximumRatePerThousandViews": 100,
      "basis": "VIEWS_PER_1000",
      "currency": "GHS"
    }
  }
}
```

---

## 3. Distributor Payout System

### Overview

Distributors earn money based on the **number of views** their posted content receives. The payout is calculated as:

```
Payout (GH₵) = (Views ÷ 1000) × Payout Rate per 1000 Views
```

### Payout Configuration

| Parameter | Value | Notes |
|-----------|-------|-------|
| Minimum Rate | GH₵5 per 1000 views | Creators cannot set lower |
| Maximum Rate | GH₵100 per 1000 views | Configurable by creator |
| Payment Basis | Views per 1000 | Standard metric |
| Currency | GHS | All payouts in Ghanaian Cedis |

### Examples

**Example 1: Light Traffic**
- Video Views: 1,000
- Payout Rate: GH₵5 per 1000 views
- Earnings: 1 × GH₵5 = **GH₵5**

**Example 2: Moderate Traffic**
- Video Views: 6,000
- Payout Rate: GH₵10 per 1000 views
- Earnings: 6 × GH₵10 = **GH₵60**

**Example 3: High Traffic**
- Video Views: 50,000
- Payout Rate: GH₵15 per 1000 views
- Earnings: 50 × GH₵15 = **GH₵750**

### Key Features

1. **Multiple Submissions Allowed**
   - Distributors can post the same or different content multiple times within a campaign period
   - Each submission is tracked independently
   - Payouts accumulate across all submissions

2. **Multiple Content Pieces**
   - Campaigns can have multiple content clips
   - Distributors choose which content to post
   - Each content piece can be posted multiple times

3. **Real-time Payout Tracking**
   - View counts are tracked in real-time
   - Payouts are calculated automatically as views accumulate
   - Payment status is visible in distributor dashboard

4. **Campaign-Specific Rates**
   - Each campaign sets its own payout rate
   - Rates must be between GH₵5 and GH₵100 per 1000 views
   - Distributors see the rate when joining a campaign

### Database Schema

#### Attribution Records (Enhanced)
```sql
payout_rate_per_thousand_views INTEGER -- Campaign's rate
calculated_payout INTEGER -- Payout in cents (GH₵ × 100)
payoutEligible BOOLEAN -- True if views > 0
```

#### Distributor Earnings Table (New)
```sql
CREATE TABLE distributor_earnings (
  id TEXT PRIMARY KEY,
  distributor_user_id TEXT -- FK to users
  campaign_id TEXT -- FK to campaigns
  total_views_tracked INTEGER -- Total views across submissions
  total_earnings INTEGER -- Total in cents (GH₵ × 100)
  payout_status TEXT -- PENDING or COMPLETED
  created_at TIMESTAMPTZ
  updated_at TIMESTAMPTZ
  UNIQUE (distributor_user_id, campaign_id)
)
```

### API Endpoints

#### Get Distributor Earnings
```
GET /api/earnings
```

Returns all earnings for the authenticated distributor across all campaigns.

Response:
```json
{
  "data": {
    "totalEarnings": "245.50",
    "totalViews": 15000,
    "campaigns": [
      {
        "id": "ern_xxx",
        "campaignId": "cmp_xxx",
        "totalViewsTracked": 6000,
        "totalEarnings": "60.00",
        "payoutStatus": "PENDING",
        "createdAt": "2026-03-20T10:00:00Z",
        "updatedAt": "2026-03-20T15:30:00Z"
      },
      ...
    ]
  }
}
```

#### Get Campaign Earnings
```
GET /api/campaigns/{campaignId}/earnings
```

Returns all distributor earnings for a specific campaign (owner only).

Response:
```json
{
  "data": {
    "campaignId": "cmp_xxx",
    "campaignTitle": "Summer Fashion Collection",
    "totalDistributorEarnings": "2400.00",
    "totalDistributorViews": 150000,
    "distributors": [
      {
        "id": "ern_xxx",
        "distributorUserId": "usr_xxx",
        "totalViewsTracked": 50000,
        "totalEarnings": "500.00",
        "payoutStatus": "PENDING",
        "createdAt": "2026-03-20T10:00:00Z",
        "updatedAt": "2026-03-20T15:30:00Z"
      },
      ...
    ]
  }
}
```

---

## 4. Campaign Creation Flow

### New Fields

When creating a campaign, big creators now provide:

```typescript
{
  // ... existing fields ...
  pricingTier: 'TIER_1' | 'TIER_2' | 'TIER_3',  // New
  selectedAddOns: string[],  // New: Array of add-on IDs
  payoutRatePerThousandViews: number,  // New: GH₵5-100
}
```

### Calculation Example

**Creator creates campaign with:**
- Tier: TIER_2 (Professional)
- Add-ons: LIGHT_BOOST
- Payout Rate: GH₵10 per 1000 views

**Total Cost to Creator:**
- Tier 2: GH₵200
- Light Boost: GH₵50
- **Total: GH₵250**

**Distributor payouts per 1000 views:**
- Rate: GH₵10 per 1000 views
- If distributor gets 50k views on a post: GH₵500

---

## 5. Architecture Changes

### Database Changes
1. Added `pricing_tier` enum with TIER_1, TIER_2, TIER_3
2. Added `selected_add_ons` JSONB field to campaigns
3. Added `payout_rate_per_thousand_views` to campaigns
4. Enhanced `attribution_records` with payout calculation fields
5. Created new `distributor_earnings` table for aggregated earnings

### Schema Updates
- New migration: `0002_schema_phase3_pricing_payout.sql`
- All migrations are applied automatically on app startup

### Code Structure
- `src/server/pricing-config.ts` - Pricing constants and utilities
- `src/server/repositories/platform-repository.ts` - Enhanced with earnings functions
- `src/app/api/pricing/route.ts` - Pricing information endpoint
- `src/app/api/earnings/route.ts` - Distributor earnings endpoint
- `src/app/api/campaigns/[id]/earnings/route.ts` - Campaign earnings endpoint
- `src/lib/validation.ts` - Updated validation schemas

---

## 6. Frontend Integration Guide

### For Campaign Creation Form
1. Show pricing tier selector (radio buttons or cards)
2. Show optional add-ons checkboxes
3. Display total cost calculation (tier + add-ons)
4. Allow creator to set payout rate (GH₵5-100 slider)
5. Show example distributor earnings at the bottom

### For Distributor Dashboard
1. Display "My Earnings" section
2. Show total earnings across all campaigns
3. List campaigns with individual earnings breakdowns
4. Show views tracked and payout status
5. Link to detailed campaign earnings page

### For Campaign Owner Analytics
1. Show "Distributor Payouts" section
2. Total amount paid to distributors
3. List of active distributors and their earnings
4. Real-time view counts per distributor

---

## 7. Important Notes

### Payout Calculations
- All payouts are calculated automatically when views are recorded
- Payouts are stored in cents (GH₵ × 100) in the database
- Frontend displays payouts in GHS with 2 decimal places

### View Tracking
- Views are tracked automatically through the tracking system
- Each submission's views are aggregated into distributor earnings
- Payouts update in real-time as new view metrics are recorded

### Currency
- All pricing and payouts use **GHS (Ghanaian Cedis)**
- Updated currency enum to include 'GHS' alongside 'USD' and 'NGN'

### Validation
- Payout rate must be between GH₵5 and GH₵100 (minimum enforced at DB level)
- Add-ons must be valid IDs from the configured set
- Pricing tier must be one of: TIER_1, TIER_2, TIER_3

---

## 8. Migration Notes

After deploying this update:
1. Database migrations are applied automatically
2. All existing campaigns get default values:
   - `pricingTier`: TIER_1
   - `selectedAddOns`: []
   - `payoutRatePerThousandViews`: 5
3. No manual migration steps required
4. Backward compatible with any existing campaign data

---

## 9. Testing Checklist

- [ ] Create campaign with TIER_1, TIER_2, TIER_3
- [ ] Add different combinations of add-ons
- [ ] Verify payout rate validation (min 5, max 100)
- [ ] Submit content to campaign and track views
- [ ] Verify payout calculations
- [ ] Query distributor earnings endpoint
- [ ] Query campaign earnings endpoint (as owner)
- [ ] Verify Facebook is available as a platform
- [ ] Test migration on fresh database
- [ ] Test migration on existing database

---

## Contact & Support

For questions about implementation details, refer to:
- `src/server/pricing-config.ts` - Configuration and utility functions
- `src/server/repositories/platform-repository.ts` - Database operations
- API route handlers in `src/app/api/`
