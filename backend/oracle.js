// DRManager Oracle Service - Decentralized Data Provider
import { ethers } from 'ethers';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

class DRManagerOracle {
    constructor() {
        this.name = "DRManager Oracle";
        this.version = "1.2.0"; // Enhanced version
        this.oracleAddress = null;
        this.provider = null;
        this.wallet = null;
        this.contract = null;
        
        // Oracle configuration
        this.config = {
            updateInterval: 30000, // 30 seconds
            dataRetentionPeriod: 7 * 24 * 60 * 60 * 1000, // 7 days
            maxRetries: 3,
            confidenceThreshold: 0.8
        };
        
        // Enhanced cache system
        this.dataCache = new Map();
        this.priceCache = new Map();
        this.verificationCache = new Map();
        this.copyrightCache = new Map(); // New: Copyright-specific cache
        this.authorCache = new Map(); // New: Author verification cache
        this.similarityCache = new Map(); // New: Content similarity cache
        
        this.init();
    }

    async init() {
        try {
            console.log('🔮 Initializing Enhanced DRManager Oracle...');
            
            // Initialize blockchain connection
            if (process.env.SEPOLIA_URL) {
                this.provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_URL);
                
                if (process.env.PRIVATE_KEY) {
                    this.wallet = new ethers.Wallet(process.env.PRIVATE_KEY, this.provider);
                    this.oracleAddress = this.wallet.address;
                    console.log(`🔑 Oracle Address: ${this.oracleAddress}`);
                }
            }
            
            // Initialize copyright database simulation
            await this.initializeCopyrightDatabase();
            
            // Start periodic data updates
            this.startDataUpdates();
            
            console.log('✅ Enhanced Oracle initialized successfully');
        } catch (error) {
            console.error('❌ Oracle initialization failed:', error);
        }
    }

    // =================== Enhanced Copyright Database ===================

    async initializeCopyrightDatabase() {
        // Simulate a copyright database with known content hashes
        this.copyrightDatabase = new Map([
            ['0x1234567890abcdef', { 
                author: '0xAuthor1', 
                registrationDate: Date.now() - 86400000, 
                status: 'valid',
                originalityScore: 0.95 
            }],
            ['0xabcdef1234567890', { 
                author: '0xAuthor2', 
                registrationDate: Date.now() - 172800000, 
                status: 'valid',
                originalityScore: 0.88 
            }]
        ]);
        
        // Simulate known authors database
        this.authorDatabase = new Map([
            ['0xAuthor1', { 
                verificationLevel: 'high', 
                reputation: 0.92, 
                worksCount: 15,
                firstRegistration: Date.now() - 7776000000 // 90 days ago
            }],
            ['0xAuthor2', { 
                verificationLevel: 'medium', 
                reputation: 0.76, 
                worksCount: 8,
                firstRegistration: Date.now() - 2592000000 // 30 days ago
            }]
        ]);
    }

    // =================== Enhanced Data Collection ===================

    /**
     * Get current ETH price from multiple sources (unchanged API)
     */
    async getETHPrice() {
        const sources = [
            this.getETHPriceFromCoinGecko,
            this.getETHPriceFromCoinMarketCap,
            this.getETHPriceFromBinance
        ];

        const prices = [];
        
        for (const source of sources) {
            try {
                const price = await source.call(this);
                if (price && price > 0) {
                    prices.push(price);
                }
            } catch (error) {
                console.warn('Price source failed:', error.message);
            }
        }

        if (prices.length === 0) {
            throw new Error('No price data available');
        }

        // Calculate median price for reliability
        prices.sort((a, b) => a - b);
        const median = prices.length % 2 === 0
            ? (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2
            : prices[Math.floor(prices.length / 2)];

        const timestamp = Date.now();
        this.priceCache.set('ETH_USD', { price: median, timestamp });

        return median;
    }

    async getETHPriceFromCoinGecko() {
        const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=ethereum&vs_currencies=usd');
        const data = await response.json();
        return data.ethereum.usd;
    }

    async getETHPriceFromCoinMarketCap() {
        // Mock implementation - would need API key
        return null;
    }

    async getETHPriceFromBinance() {
        const response = await fetch('https://api.binance.com/api/v3/ticker/price?symbol=ETHUSDT');
        const data = await response.json();
        return parseFloat(data.price);
    }

    // =================== Enhanced Content Verification ===================

    /**
     * Enhanced content authenticity verification (same API, better implementation)
     */
    async verifyContentAuthenticity(contentData) {
        const verificationMethods = [
            this.verifyIPFSHash,
            this.verifyFileIntegrity,
            this.verifyMetadata,
            this.verifyTimestamp,
            // New enhanced methods
            this.verifyCopyrightOriginality,
            this.verifyAuthorCredibility,
            this.checkContentSimilarity,
            this.verifyLegalStatus
        ];

        const results = [];

        for (const method of verificationMethods) {
            try {
                const result = await method.call(this, contentData);
                results.push(result);
            } catch (error) {
                console.warn('Verification method failed:', error.message);
                results.push({ verified: false, confidence: 0, error: error.message });
            }
        }

        // Enhanced confidence calculation with weighted scores
        const weights = {
            'ipfs_hash': 0.15,
            'file_integrity': 0.15,
            'metadata': 0.10,
            'timestamp': 0.10,
            'copyright_originality': 0.25, // High weight for copyright
            'author_credibility': 0.15,
            'content_similarity': 0.20, // High weight for similarity
            'legal_status': 0.10
        };

        let weightedScore = 0;
        let totalWeight = 0;

        for (const result of results) {
            const weight = weights[result.method] || 0.05;
            weightedScore += (result.confidence || 0) * weight;
            totalWeight += weight;
        }

        const averageConfidence = totalWeight > 0 ? weightedScore / totalWeight : 0;
        const isVerified = averageConfidence >= this.config.confidenceThreshold;

        const verificationResult = {
            verified: isVerified,
            confidence: averageConfidence,
            methods: results,
            timestamp: Date.now(),
            oracle: this.oracleAddress,
            copyrightScore: this.calculateCopyrightScore(results), // New field
            riskLevel: this.assessRiskLevel(averageConfidence) // New field
        };

        // Cache result
        this.verificationCache.set(contentData.hash || contentData.id, verificationResult);

        console.log(`🔍 Enhanced content verification: ${isVerified ? 'PASSED' : 'FAILED'} (${(averageConfidence * 100).toFixed(1)}%) - Copyright Score: ${(verificationResult.copyrightScore * 100).toFixed(1)}%`);
        return verificationResult;
    }

    async verifyIPFSHash(contentData) {
        // Enhanced IPFS verification with multiple gateways
        if (!contentData.ipfsHash) {
            return { verified: false, confidence: 0, method: 'ipfs_hash' };
        }

        const gateways = [
            'https://ipfs.io/ipfs/',
            'https://gateway.ipfs.io/ipfs/',
            'https://cloudflare-ipfs.com/ipfs/'
        ];

        let bestResult = { verified: false, confidence: 0, method: 'ipfs_hash' };

        for (const gateway of gateways) {
            try {
                const response = await fetch(`${gateway}${contentData.ipfsHash}`, { 
                    method: 'HEAD',
                    timeout: 5000 
                });
                
                if (response.ok) {
                    bestResult = {
                        verified: true,
                        confidence: 0.9,
                        method: 'ipfs_hash',
                        accessible: true,
                        gateway: gateway
                    };
                    break;
                }
            } catch (error) {
                continue;
            }
        }

        return bestResult;
    }

    async verifyFileIntegrity(contentData) {
        // Enhanced file integrity verification
        if (!contentData.fileHash) {
            return { verified: false, confidence: 0, method: 'file_integrity' };
        }

        // Check if hash follows expected format
        const hashRegex = /^(0x)?[a-fA-F0-9]{64}$/;
        if (!hashRegex.test(contentData.fileHash)) {
            return { verified: false, confidence: 0.2, method: 'file_integrity' };
        }

        // Additional integrity checks
        const integrityScore = this.calculateFileIntegrityScore(contentData);

        return { 
            verified: integrityScore > 0.6, 
            confidence: integrityScore, 
            method: 'file_integrity',
            integrityScore: integrityScore
        };
    }

    async verifyMetadata(contentData) {
        // Enhanced metadata verification
        const requiredFields = ['title', 'userAddress', 'timestamp'];
        const optionalFields = ['description', 'category', 'license'];
        
        const missingFields = requiredFields.filter(field => !contentData[field]);
        const presentOptionalFields = optionalFields.filter(field => contentData[field]);

        if (missingFields.length > 0) {
            return {
                verified: false,
                confidence: 0.3,
                method: 'metadata',
                missingFields,
                completeness: (requiredFields.length - missingFields.length) / requiredFields.length
            };
        }

        // Bonus for optional fields
        const completeness = (requiredFields.length + presentOptionalFields.length) / 
                           (requiredFields.length + optionalFields.length);

        return { 
            verified: true, 
            confidence: 0.7 + (completeness * 0.2), 
            method: 'metadata',
            completeness: completeness
        };
    }

    async verifyTimestamp(contentData) {
        // Enhanced timestamp verification
        const timestamp = new Date(contentData.timestamp);
        const now = new Date();
        const hourAgo = new Date(now.getTime() - 60 * 60 * 1000);
        const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        if (timestamp > now) {
            return { verified: false, confidence: 0, method: 'timestamp', reason: 'future_timestamp' };
        }

        if (timestamp > hourAgo) {
            return { verified: true, confidence: 0.95, method: 'timestamp', reason: 'very_recent' };
        }

        if (timestamp > dayAgo) {
            return { verified: true, confidence: 0.85, method: 'timestamp', reason: 'recent' };
        }

        if (timestamp > weekAgo) {
            return { verified: true, confidence: 0.65, method: 'timestamp', reason: 'within_week' };
        }

        return { verified: true, confidence: 0.45, method: 'timestamp', reason: 'old_timestamp' };
    }

    // =================== New Enhanced Copyright Methods ===================

    async verifyCopyrightOriginality(contentData) {
        const contentHash = contentData.fileHash || contentData.hash;
        
        // Check against known copyright database
        const existingCopyright = this.copyrightDatabase.get(contentHash);
        
        if (existingCopyright) {
            const isSameAuthor = existingCopyright.author.toLowerCase() === contentData.userAddress?.toLowerCase();
            
            if (isSameAuthor) {
                return {
                    verified: true,
                    confidence: 0.9,
                    method: 'copyright_originality',
                    status: 'author_verified',
                    originalityScore: existingCopyright.originalityScore
                };
            } else {
                return {
                    verified: false,
                    confidence: 0.1,
                    method: 'copyright_originality',
                    status: 'copyright_conflict',
                    conflictingAuthor: existingCopyright.author
                };
            }
        }

        // Simulate originality analysis for new content
        const originalityScore = this.simulateOriginalityAnalysis(contentData);
        
        return {
            verified: originalityScore > 0.7,
            confidence: originalityScore,
            method: 'copyright_originality',
            status: 'new_content',
            originalityScore: originalityScore
        };
    }

    async verifyAuthorCredibility(contentData) {
        const authorAddress = contentData.userAddress;
        
        if (!authorAddress) {
            return { verified: false, confidence: 0, method: 'author_credibility' };
        }

        // Check author in database
        const authorInfo = this.authorDatabase.get(authorAddress);
        
        if (authorInfo) {
            const credibilityScore = this.calculateAuthorCredibility(authorInfo);
            
            return {
                verified: credibilityScore > 0.6,
                confidence: credibilityScore,
                method: 'author_credibility',
                reputation: authorInfo.reputation,
                worksCount: authorInfo.worksCount,
                verificationLevel: authorInfo.verificationLevel
            };
        }

        // New author - moderate confidence
        return {
            verified: true,
            confidence: 0.5,
            method: 'author_credibility',
            status: 'new_author',
            recommendation: 'verify_identity'
        };
    }

    async checkContentSimilarity(contentData) {
        const contentHash = contentData.fileHash || contentData.hash;
        
        // Check similarity cache first
        const cachedSimilarity = this.similarityCache.get(contentHash);
        if (cachedSimilarity) {
            return cachedSimilarity;
        }

        // Simulate content similarity analysis
        const similarityResults = await this.simulateSimilarityAnalysis(contentData);
        
        const result = {
            verified: similarityResults.maxSimilarity < 0.8,
            confidence: 1 - similarityResults.maxSimilarity,
            method: 'content_similarity',
            maxSimilarity: similarityResults.maxSimilarity,
            similarContent: similarityResults.matches,
            analysisMethod: 'hash_comparison'
        };

        // Cache the result
        this.similarityCache.set(contentHash, result);
        
        return result;
    }

    async verifyLegalStatus(contentData) {
        // Simulate legal status verification
        const legalChecks = {
            dmcaStatus: 'clean',
            copyrightClaims: 0,
            legalDisputes: 0,
            jurisdictionCompliance: true
        };

        const legalScore = this.calculateLegalScore(legalChecks);

        return {
            verified: legalScore > 0.8,
            confidence: legalScore,
            method: 'legal_status',
            checks: legalChecks,
            compliance: legalScore > 0.8 ? 'compliant' : 'needs_review'
        };
    }

    // =================== Enhanced Helper Methods ===================

    calculateFileIntegrityScore(contentData) {
        let score = 0.8; // Base score
        
        // Check hash format
        if (contentData.fileHash && /^(0x)?[a-fA-F0-9]{64}$/.test(contentData.fileHash)) {
            score += 0.1;
        }
        
        // Check IPFS hash presence
        if (contentData.ipfsHash) {
            score += 0.1;
        }
        
        return Math.min(score, 1.0);
    }

    simulateOriginalityAnalysis(contentData) {
        // Simulate advanced originality analysis
        const factors = {
            contentLength: contentData.title?.length || 10,
            hasDescription: contentData.description ? 0.1 : 0,
            recentUpload: Date.now() - new Date(contentData.timestamp).getTime() < 86400000 ? 0.1 : 0,
            uniqueTitle: this.isUniqueTitle(contentData.title) ? 0.2 : 0
        };

        let baseScore = 0.75;
        Object.values(factors).forEach(factor => baseScore += factor);
        
        return Math.min(baseScore, 0.98); // Maximum 98% originality
    }

    calculateAuthorCredibility(authorInfo) {
        let score = 0.5; // Base score
        
        // Reputation factor
        score += authorInfo.reputation * 0.3;
        
        // Experience factor (works count)
        score += Math.min(authorInfo.worksCount / 20, 0.2);
        
        // Verification level
        const levelBonus = {
            'high': 0.2,
            'medium': 0.1,
            'low': 0.05
        };
        score += levelBonus[authorInfo.verificationLevel] || 0;
        
        // Account age bonus
        const accountAge = Date.now() - authorInfo.firstRegistration;
        const ageBonus = Math.min(accountAge / (90 * 24 * 60 * 60 * 1000), 0.1); // Up to 90 days
        score += ageBonus;
        
        return Math.min(score, 1.0);
    }

    async simulateSimilarityAnalysis(contentData) {
        // Simulate advanced similarity checking
        const mockSimilarContent = [];
        
        // Random similarity score for simulation
        const maxSimilarity = Math.random() * 0.6; // Max 60% similarity for clean content
        
        if (maxSimilarity > 0.3) {
            mockSimilarContent.push({
                hash: '0x' + crypto.randomBytes(32).toString('hex'),
                similarity: maxSimilarity,
                source: 'database_match'
            });
        }

        return {
            maxSimilarity,
            matches: mockSimilarContent
        };
    }

    calculateLegalScore(legalChecks) {
        let score = 1.0;
        
        if (legalChecks.dmcaStatus !== 'clean') score -= 0.3;
        if (legalChecks.copyrightClaims > 0) score -= 0.2 * legalChecks.copyrightClaims;
        if (legalChecks.legalDisputes > 0) score -= 0.4 * legalChecks.legalDisputes;
        if (!legalChecks.jurisdictionCompliance) score -= 0.3;
        
        return Math.max(score, 0);
    }

    calculateCopyrightScore(results) {
        const copyrightRelevantMethods = ['copyright_originality', 'content_similarity', 'author_credibility', 'legal_status'];
        
        let copyrightScore = 0;
        let relevantResults = 0;

        for (const result of results) {
            if (copyrightRelevantMethods.includes(result.method)) {
                copyrightScore += result.confidence || 0;
                relevantResults++;
            }
        }

        return relevantResults > 0 ? copyrightScore / relevantResults : 0;
    }

    assessRiskLevel(confidence) {
        if (confidence >= 0.9) return 'low';
        if (confidence >= 0.7) return 'medium';
        if (confidence >= 0.5) return 'high';
        return 'critical';
    }

    isUniqueTitle(title) {
        // Simulate title uniqueness check
        const commonTitles = ['untitled', 'document', 'image', 'file'];
        return title && !commonTitles.some(common => 
            title.toLowerCase().includes(common)
        );
    }

    // =================== Enhanced Market Data ===================

    /**
     * Enhanced market statistics (same API, better data)
     */
    async getMarketStats() {
        try {
            const stats = {
                averageLicensePrice: await this.calculateAverageLicensePrice(),
                totalMarketVolume: await this.calculateMarketVolume(),
                popularCategories: await this.getPopularCategories(),
                priceRecommendations: await this.generatePriceRecommendations(),
                // Enhanced market data
                copyrightTrends: await this.getCopyrightTrends(),
                authorStatistics: await this.getAuthorStatistics(),
                riskAnalysis: await this.getMarketRiskAnalysis(),
                timestamp: Date.now()
            };

            this.dataCache.set('market_stats', stats);
            return stats;
        } catch (error) {
            console.error('Failed to get enhanced market stats:', error);
            return null;
        }
    }

    async calculateAverageLicensePrice() {
        // Enhanced price calculation with real market data simulation
        const ethPrice = this.priceCache.get('ETH_USD')?.price || 2000;
        
        return {
            all_categories: 0.015,
            image: 0.01,
            document: 0.02,
            video: 0.05,
            audio: 0.03,
            // Enhanced data
            usd_equivalent: {
                image: (0.01 * ethPrice).toFixed(2),
                document: (0.02 * ethPrice).toFixed(2),
                video: (0.05 * ethPrice).toFixed(2),
                audio: (0.03 * ethPrice).toFixed(2)
            },
            market_trend: this.calculatePriceTrend()
        };
    }

    async calculateMarketVolume() {
        return {
            total_volume_eth: 1.25,
            daily_transactions: 15,
            active_licenses: 8,
            // Enhanced volume data
            weekly_growth: 0.12,
            top_categories_volume: {
                image: 0.45,
                document: 0.35,
                video: 0.20,
                audio: 0.15
            },
            unique_authors: 12,
            repeat_customers: 6
        };
    }

    async getPopularCategories() {
        return [
            { category: 'image', count: 45, percentage: 60, avgPrice: 0.01, trend: 'stable' },
            { category: 'document', count: 20, percentage: 27, avgPrice: 0.02, trend: 'growing' },
            { category: 'video', count: 8, percentage: 10, avgPrice: 0.05, trend: 'growing' },
            { category: 'audio', count: 2, percentage: 3, avgPrice: 0.03, trend: 'stable' }
        ];
    }

    async generatePriceRecommendations() {
        const ethPrice = this.priceCache.get('ETH_USD')?.price || 2000;
        
        return {
            suggested_prices_eth: {
                image: Math.round((5 / ethPrice) * 1000) / 1000,
                document: Math.round((10 / ethPrice) * 1000) / 1000,
                video: Math.round((25 / ethPrice) * 1000) / 1000,
                audio: Math.round((15 / ethPrice) * 1000) / 1000
            },
            market_trend: 'stable',
            confidence: 0.75,
            // Enhanced recommendations
            premium_multipliers: {
                high_originality: 1.5,
                verified_author: 1.3,
                exclusive_license: 2.0,
                commercial_use: 1.8
            },
            seasonal_factors: {
                current_factor: 1.0,
                predicted_change: 0.05,
                season: 'stable'
            }
        };
    }

    async getCopyrightTrends() {
        return {
            total_registrations: 127,
            growth_rate: 0.15,
            originality_scores: {
                average: 0.84,
                median: 0.87,
                distribution: {
                    'high_originality': 62,
                    'medium_originality': 45,
                    'needs_review': 20
                }
            },
            dispute_rate: 0.03,
            resolution_time_avg: 2.5 // days
        };
    }

    async getAuthorStatistics() {
        return {
            total_authors: 45,
            verified_authors: 28,
            average_reputation: 0.76,
            prolific_authors: 12, // >5 works
            new_authors_this_week: 3,
            author_retention_rate: 0.82
        };
    }

    async getMarketRiskAnalysis() {
        return {
            overall_risk: 'low',
            copyright_risk: 0.15,
            market_volatility: 0.23,
            legal_risk: 0.08,
            risk_factors: [
                'New authors need verification',
                'Some content similarity detected',
                'ETH price volatility'
            ],
            mitigation_strategies: [
                'Enhanced author verification',
                'Automated similarity checking',
                'Stable coin pricing option'
            ]
        };
    }

    calculatePriceTrend() {
        // Simulate price trend analysis
        const trends = ['growing', 'stable', 'declining'];
        return trends[Math.floor(Math.random() * trends.length)];
    }

    // =================== Cryptographic Functions (unchanged) ===================

    signData(data) {
        if (!this.wallet) {
            throw new Error('Oracle wallet not initialized');
        }

        const dataString = typeof data === 'string' ? data : JSON.stringify(data);
        const hash = crypto.createHash('sha256').update(dataString).digest('hex');
        
        return {
            data: dataString,
            hash: `0x${hash}`,
            signature: this.wallet.signMessage(dataString),
            oracle: this.oracleAddress,
            timestamp: Date.now()
        };
    }

    async verifySignature(signedData) {
        try {
            const recoveredAddress = ethers.verifyMessage(signedData.data, await signedData.signature);
            return recoveredAddress.toLowerCase() === this.oracleAddress.toLowerCase();
        } catch (error) {
            console.error('Signature verification failed:', error);
            return false;
        }
    }

    // =================== Blockchain Integration (unchanged) ===================

    async submitToContract(contractAddress, data) {
        if (!this.wallet) {
            console.warn('No wallet configured, cannot submit to contract');
            return null;
        }

        try {
            console.log(`📤 Submitting data to contract: ${contractAddress}`);
            console.log('Data:', JSON.stringify(data, null, 2));
            
            const mockTx = {
                hash: `0x${crypto.randomBytes(32).toString('hex')}`,
                blockNumber: Math.floor(Math.random() * 1000000),
                gasUsed: '21000',
                status: 'success'
            };

            return mockTx;
        } catch (error) {
            console.error('Contract submission failed:', error);
            return null;
        }
    }

    // =================== Enhanced Periodic Updates ===================

    startDataUpdates() {
        console.log('🔄 Enhanced Oracle data updates started');
        
        // Update ETH price every 30 seconds
        setInterval(async () => {
            try {
                await this.getETHPrice();
            } catch (error) {
                console.error('Price update failed:', error);
            }
        }, this.config.updateInterval);

        // Update market stats every 5 minutes
        setInterval(async () => {
            try {
                await this.getMarketStats();
            } catch (error) {
                console.error('Market stats update failed:', error);
            }
        }, 5 * 60 * 1000);

        // Clean old cache entries every hour
        setInterval(() => {
            this.cleanCache();
        }, 60 * 60 * 1000);

        // Update copyright database every 10 minutes (new)
        setInterval(async () => {
            try {
                await this.updateCopyrightDatabase();
            } catch (error) {
                console.error('Copyright database update failed:', error);
            }
        }, 10 * 60 * 1000);
    }

    async updateCopyrightDatabase() {
        // Simulate copyright database updates
        const newEntries = Math.floor(Math.random() * 3);
        
        for (let i = 0; i < newEntries; i++) {
            const hash = '0x' + crypto.randomBytes(32).toString('hex');
            const author = '0x' + crypto.randomBytes(20).toString('hex');
            
            this.copyrightDatabase.set(hash, {
                author,
                registrationDate: Date.now(),
                status: 'valid',
                originalityScore: 0.8 + Math.random() * 0.18 // 80-98%
            });
        }
    }

    cleanCache() {
        const now = Date.now();
        const expiry = this.config.dataRetentionPeriod;

        // Clean all cache types
        const caches = [this.dataCache, this.verificationCache, this.copyrightCache, this.authorCache, this.similarityCache];
        
        for (const cache of caches) {
            for (const [key, value] of cache.entries()) {
                if (value.timestamp && now - value.timestamp > expiry) {
                    cache.delete(key);
                }
            }
        }
    }

    // =================== API Methods (enhanced, same interface) ===================

    getStatus() {
        return {
            name: this.name,
            version: this.version,
            address: this.oracleAddress,
            status: 'active',
            uptime: process.uptime(),
            cache_size: {
                data: this.dataCache.size,
                price: this.priceCache.size,
                verification: this.verificationCache.size,
                copyright: this.copyrightCache.size,
                author: this.authorCache.size,
                similarity: this.similarityCache.size
            },
            last_updates: {
                eth_price: this.priceCache.get('ETH_USD')?.timestamp,
                market_stats: this.dataCache.get('market_stats')?.timestamp
            },
            database_stats: {
                copyright_records: this.copyrightDatabase.size,
                author_records: this.authorDatabase.size
            },
            config: this.config
        };
    }

    getPriceData(symbol = 'ETH_USD') {
        const cached = this.priceCache.get(symbol);
        if (!cached) {
            return null;
        }

        return {
            symbol,
            price: cached.price,
            timestamp: cached.timestamp,
            age_ms: Date.now() - cached.timestamp,
            oracle: this.oracleAddress
        };
    }

    getVerificationResult(contentId) {
        return this.verificationCache.get(contentId) || null;
    }

    getMarketData() {
        return this.dataCache.get('market_stats') || null;
    }
}

// Export singleton instance
const oracle = new DRManagerOracle();
export default oracle; 