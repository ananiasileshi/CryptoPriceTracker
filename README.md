# 💰 Crypto Price Tracker Dashboard

A modern, real-time cryptocurrency price tracking dashboard built with Next.js, TypeScript, and Tailwind CSS. Features live market data, interactive charts, and a personalized watchlist.

## 🚀 Features

### Core Functionality
- **Live Cryptocurrency Dashboard** - Display top 20 cryptocurrencies by market capitalization
- **Real-time Prices** - Auto-refreshing prices every 30 seconds with visual "LIVE" indicator
- **Price Update Notifications** - Toast notifications when prices update
- **Interactive Charts** - Price history with selectable timeframes (1D, 7D, 1M)
- **Manual Refresh** - Instant refresh button with spinning animation
- **Last Updated Timestamp** - Shows exact time of last price update
- **Search & Filter** - Find cryptocurrencies by name or symbol
- **Watchlist** - Save favorite coins with localStorage persistence
- **Responsive Design** - Works perfectly on desktop, tablet, and mobile
- **Smooth Animations** - Price changes with smooth transitions

### Technical Features
- **TypeScript** - Type-safe development
- **Next.js 16** - Production-ready React framework
- **Tailwind CSS** - Modern, utility-first styling
- **Chart.js** - Interactive price charts
- **CoinGecko API** - Free, reliable crypto data
- **Context API** - Global state management
- **SWR Ready** - Optimized data fetching architecture

## 🛠️ Tech Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Chart.js with React wrapper
- **Icons**: Lucide React
- **Data**: CoinGecko API
- **State**: React Context API
- **Storage**: localStorage for watchlist persistence

## 📦 Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd crypto-tracker
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 🏗️ Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── coin/[id]/         # Dynamic coin detail pages
│   ├── watchlist/         # Watchlist page
│   ├── layout.tsx         # Root layout with providers
│   └── page.tsx           # Main dashboard
├── components/            # Reusable React components
│   ├── CryptoCard.tsx     # Individual crypto card
│   ├── CryptoTable.tsx    # Data table view
│   ├── SearchBar.tsx      # Search with suggestions
│   ├── PriceChart.tsx     # Interactive price chart
│   ├── LoadingSpinner.tsx # Loading state
│   └── ErrorMessage.tsx   # Error handling
├── contexts/              # React Context providers
│   └── WatchlistContext.tsx
├── services/              # API service layer
│   └── coingecko.ts       # CoinGecko API integration
└── types/                 # TypeScript type definitions
    └── crypto.ts          # Crypto data types
```

## 🎯 Key Features Explained

### Dashboard View
- **Grid/Table Toggle** - Switch between card grid and data table layouts
- **Live Search** - Real-time cryptocurrency search with dropdown suggestions
- **Quick Actions** - Add/remove coins from watchlist with one click
- **Price Indicators** - Visual green/red indicators for price changes
- **Mini Sparklines** - 7-day price trend charts on each card

### Coin Detail Page
- **Interactive Charts** - Zoomable price charts with multiple timeframes
- **Comprehensive Stats** - Market cap, volume, supply, ATH/ATL data
- **Watchlist Integration** - Quick add/remove from detail view
- **Rich Descriptions** - Detailed coin information and categories

### Watchlist
- **Persistent Storage** - Watchlist saved in localStorage
- **Quick Management** - Add/remove individual coins or clear all
- **Performance Tracking** - Monitor your favorite cryptocurrencies
- **Empty State** - Helpful guidance when watchlist is empty

## 🎨 Design Principles

- **Clean Interface** - Minimal, distraction-free design
- **Consistent Components** - Unified styling across all views
- **Responsive Layout** - Optimized for all screen sizes
- **Accessibility** - Semantic HTML and ARIA labels
- **Performance** - Fast loading and smooth interactions

## 🔧 API Integration

The app uses the CoinGecko API for cryptocurrency data:

- **Top Cryptocurrencies**: `/coins/markets`
- **Coin Details**: `/coins/{id}`
- **Market Charts**: `/coins/{id}/market_chart`
- **Search**: `/search`

All API calls include proper error handling and rate limiting awareness.

## 📱 Responsive Design

- **Mobile**: Single column layout with optimized touch targets
- **Tablet**: Two-column grid with enhanced spacing
- **Desktop**: Multi-column layouts with full feature set
- **Adaptive Charts** - Charts resize appropriately for all devices

## 🚀 Performance Optimizations

- **Lazy Loading** - Components load as needed
- **Efficient State** - Optimized React state management
- **API Caching** - Ready for SWR implementation
- **Minimal Bundle** - Optimized dependencies and imports

## 🛡️ Error Handling

- **Graceful Fallbacks** - User-friendly error messages
- **Retry Mechanisms** - Easy retry options for failed requests
- **Loading States** - Clear loading indicators
- **Offline Support** - Watchlist works without internet

## 📈 Future Enhancements

- **Portfolio Tracking** - Add holdings and profit/loss calculations
- **Price Alerts** - Notifications for price thresholds
- **Advanced Charts** - More chart types and technical indicators
- **Dark Mode** - Theme switching capability
- **More Exchanges** - Additional data sources
- **Export Data** - CSV/PDF export functionality

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- **CoinGecko** - For providing excellent cryptocurrency data API
- **Next.js Team** - For the amazing React framework
- **Tailwind CSS** - For the utility-first CSS framework
- **Chart.js** - For the powerful charting library

---

Built with ❤️ using modern web technologies
