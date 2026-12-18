# KCD Marketplace UI/UX Screen Structure

## 1. Design Foundation

### Platforms

- Customer mobile app: Android and iOS
- Customer website: responsive web
- Seller Center: Next.js
- Admin, support and logistics dashboards: Next.js
- Delivery driver app: Android and iOS
- Seller mobile experience: responsive web in the initial release

### Responsive Behavior

| Area | Mobile | Tablet | Desktop |
|---|---|---|---|
| Customer home | Bottom navigation, single-column sections | Two-column product grid | Header, category rail, 4-5 product columns |
| Catalog | Search header, category rail and two-column product grid | Filter drawer or fixed sidebar | Persistent filters and catalog columns |
| Product details | Single-column gallery and content | Two-column gallery/details | Gallery, details and purchase panel in three areas |
| Checkout | Full-width steps | Two-column checkout summary | Main checkout form plus sticky order summary |
| Account | Section cards and bottom navigation | Two-column dashboard cards | Persistent account navigation |
| Seller/Admin | Mobile-friendly list pages | Collapsible navigation | Persistent sidebar and dense data tables |

### Mobile Interaction and Loading

- Keep bottom navigation and fixed purchase actions above the device safe areas.
- Keep the same side category rail and two-column catalog on iOS and Android phones; narrow the rail on compact screens.
- Preserve 60 px of trailing scroll space in both expanded and compact home category strips.
- Keep Shop category and deal filters icon-labeled, comfortably tappable, and horizontally scrollable on narrow screens.
- Keep catalog sort controls visible and tappable on compact screens; show free-shipping eligibility inside each matching product card.
- Show product search suggestions while typing, matched against product names, descriptions and categories.
- Use two independently flowing masonry columns for the phone home feed; align the first items at the top and let later cards follow their own image and content heights.
- Keep product card widths derived from the available content width.
- Show product titles on up to two lines with reserved space, and display rating stars or a "No reviews yet" fallback on every product card.
- Provide a compact add-to-cart button on product cards that adds one item without opening the product.
- Show animated product-card placeholders while catalog or product data is loading, then replace them with real content.
- Product galleries support swipe paging and a full-screen image viewer; cart additions show a brief confirmation.
- Keep checkout steps, address details, payment choices and the final action usable on short screens without horizontal overflow.

## 2. Customer Marketplace

### Authentication

- Splash
- Sign in
- Register
- OTP verification
- Password recovery
- Password reset
- Google and Facebook sign-in on login; Facebook sign-up on registration
- Social login confirmation
- Security settings

### Main Navigation

1. Home
2. Shop
3. Deals
4. Cart
5. Account

Desktop can retain the same information architecture through a header and account navigation instead of the mobile bottom tab bar.

### Customer Home

- Announcement strip
- Main promotional banner carousel
- Search
- Category grid
- Featured stores
- Flash sales
- Daily deals
- Best-selling products
- Trending products
- Recommended products
- Recently viewed products
- New arrivals
- Special promotion banners
- Bottom/footer navigation

### Search and Catalog

- Search page
- Search suggestions
- Voice/image search entry
- Typo correction
- Category filters
- Brand filters
- Price range
- Rating
- Availability
- Seller rating
- Sort controls
- Search results
- Empty results
- Recently searched

### Product

- Product gallery
- Image/video viewer
- Title and seller
- Keep the store icon and "Visit store" action on one row, with the store name shrinking to fit.
- Rating and review summary
- Variant selector
- SKU and stock state
- Price and discount
- Delivery estimate
- Warranty
- Return eligibility
- Seller offers
- Quantity selector
- Add to cart
- Buy now
- Product description
- Specifications
- Reviews
- Questions and answers
- Related products

Product media should support swipe navigation and an immersive full-screen image view. The product page keeps variant selection, quantity and purchase actions reachable on small screens.

### Cart and Checkout

- Cart
- Variant and quantity editing
- Stock validation
- Seller grouping
- Coupon application
- Delivery estimate
- Shipping address
- Address book
- Payment methods
- Order review
- Checkout confirmation
- Order placed
- Payment pending
- Payment failure

Each checkout must clearly show seller sub-orders, delivery groups, discounts and combined totals.

### Customer Account

- Profile
- Address book
- Address editor
- Order history
- Order details
- Shipment tracking
- Parent order and seller sub-orders
- Wishlist
- Reviews
- Review editor
- Refund requests
- Refund details
- Return requests
- Return details
- Notifications
- Coupons
- Loyalty points
- Legal and policy pages: Terms & Conditions, Privacy Policy, Returns & Refunds (drafts pending Sri Lankan legal review)
- Support tickets
- Ticket details
- Security settings

## 3. Seller Center

### Authentication and Onboarding

- Seller sign in
- Seller registration
- NIC verification
- Business verification
- Contact details
- Bank details
- Business address
- Document uploads
- Seller agreement
- Pending approval
- Approved/rejected status

### Seller Dashboard

- Overview metrics
- Sales
- Orders
- Revenue
- Available balance
- Pending payouts
- Product performance
- Store performance
- Notifications

### Seller Modules

- Store profile
- Store logo and banner
- Store policies
- Product list
- Product editor
- Variant editor
- SKU and barcode management
- Stock and inventory
- Bulk import
- Inventory history
- Low-stock alerts
- Order list
- Order details
- Packing slip and invoice
- Pickup request
- Cancellation
- Return requests
- Finance dashboard
- Sales reports
- Commission details
- Payout history
- Settlement reports
- Coupons
- Campaign requests
- Featured placement
- Performance metrics
- Customer complaints

## 4. Admin Dashboard

### Core Navigation

- Dashboard
- Customers
- Sellers
- Seller verification
- Products
- Categories
- Brands
- Inventory
- Orders
- Payments
- Commissions
- Payouts
- Refunds
- Returns
- Promotions
- Coupons
- Banners
- Featured stores
- Advertising
- Delivery
- Support
- Reports
- Settings
- Roles and permissions
- Audit logs

### Admin Patterns

- Data tables with search and filters
- Export actions
- Bulk actions
- Detail drawers
- Approval workflows
- Status timelines
- Confirmations for sensitive operations
- Effective-date previews
- Audit trail panels

## 5. Logistics and Driver Experience

### KCD EXPRESS Admin

- Parcel registration
- Courier customer management
- Pickup requests
- Pickup scheduling
- Parcel scanning
- Hub operations
- Sorting
- Route management
- Driver assignment
- Shipment tracking
- Proof of delivery
- Failed delivery
- Return-to-sender
- Delivery performance

### Driver Application

- Login
- Assigned tasks
- Pickup details
- Delivery details
- Route and navigation
- Status updates
- Customer OTP verification
- Proof of delivery
- COD collection
- Failed delivery reason
- Daily report

### External Courier Portal

- Registration
- Parcel creation
- Pickup booking
- Tracking
- Parcel history
- Business profile
- Billing
- Support

## 6. Initial Expo Route Mapping

The current customer app can follow this route structure:

| Area | Existing route | Status |
|---|---|---|
| Home | `app/(tabs)/index.tsx` | Existing |
| Shop | `app/(tabs)/shop.tsx` | Existing |
| Deals | `app/(tabs)/deals.tsx` | Existing |
| Cart | `app/(tabs)/cart.tsx` | Existing |
| Account | `app/(tabs)/account.tsx` | Existing |
| Product detail | `app/product/[id].tsx` | Existing |
| Store | `app/store/[name].tsx` | Existing |
| Checkout | `app/checkout.tsx` | Existing |
| Shipping address | `app/shipping-address.tsx` | Existing |
| Payment methods | `app/payment-methods.tsx` | Existing |
| Order placed | `app/order-placed.tsx` | Existing |
| Order detail | `app/order/[id].tsx` | Existing |
| Login | `app/login.tsx` | Existing |
| Seller registration | `app/supplier-register.tsx` | Existing |

### Routes to Add

- `app/register.tsx`
- `app/otp-verification.tsx`
- `app/password-recovery.tsx`
- `app/security.tsx`
- `app/search.tsx`
- `app/wishlist.tsx`
- `app/addresses.tsx`
- `app/orders/index.tsx`
- `app/orders/[id].tsx`
- `app/tracking/[orderId].tsx`
- `app/refunds/index.tsx`
- `app/returns/index.tsx`
- `app/reviews/index.tsx`
- `app/notifications.tsx`
- `app/coupons.tsx`
- `app/loyalty.tsx`
- `app/support/index.tsx`
- `app/support/[id].tsx`
- `app/legal/[document].tsx`

## 7. Shared Components

Required reusable components:

- AppShell
- ResponsiveContainer
- DesktopHeader
- MobileBottomNavigation
- AccountSidebar
- SearchBar
- CategoryGrid
- BannerCarousel
- ProductCard
- ProductGrid
- FilterDrawer
- FilterPanel
- VariantSelector
- QuantitySelector
- SellerOfferCard
- CartItem
- SellerCheckoutGroup
- AddressCard
- PaymentMethodCard
- OrderStatusTimeline
- TrackingTimeline
- RatingSummary
- ReviewCard
- QuestionCard
- EmptyState
- LoadingState
- ErrorState
- ConfirmationDialog
- Toast
- Pagination
- DataTable
- AdminFilterBar

## 8. Responsive Layout Rules

- Use 320px as the minimum supported mobile width.
- Use one content column below 600px.
- Use two product columns on most phones.
- Switch to 3-4 product columns on tablet.
- Use 4-6 product columns on desktop.
- Keep bottom actions sticky only when they do not cover content.
- Hide secondary details progressively instead of removing required actions.
- Preserve minimum touch targets of 44px.
- Keep tables on desktop and convert records to cards on mobile.
- Do not use fixed pixel widths for primary product grids.
- Use safe-area-aware headers and footers.
- Maintain consistent loading, empty and error states.

## 9. Implementation Order

1. Shared responsive layout components.
2. Mobile/desktop navigation shell.
3. Authentication and account structure.
4. Search and catalog improvements.
5. Product and seller offers.
6. Cart and multi-seller checkout.
7. Order history and tracking.
8. Wishlist, reviews, refunds and support.
9. Seller Center.
10. Admin Dashboard.
11. Logistics, courier portal and driver app.
12. Payments, ledger and commission engine.
