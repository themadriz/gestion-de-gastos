// Exchange rate service - fetches BCV official rate for VES/USD
// Uses the free ExchangeRate API (open access, no key required)

const CACHE_DURATION = 30 * 60 * 1000 // 30 minutes
let cachedRate: { rate: number; timestamp: number } | null = null

export async function getExchangeRate(): Promise<{ rate: number; source: string }> {
    // Return cached rate if fresh
    if (cachedRate && Date.now() - cachedRate.timestamp < CACHE_DURATION) {
        return { rate: cachedRate.rate, source: 'cached' }
    }

    try {
        // Primary: ExchangeRate API (free, uses BCV rates for VES)
        const res = await fetch('https://open.er-api.com/v6/latest/USD', {
            next: { revalidate: 1800 } // Cache 30 min
        })

        if (res.ok) {
            const data = await res.json()
            if (data.rates?.VES) {
                const rate = data.rates.VES
                cachedRate = { rate, timestamp: Date.now() }
                return { rate, source: 'ExchangeRate-API (BCV)' }
            }
        }

        // Fallback: Try alternative API
        const fallbackRes = await fetch('https://api.exchangerate-api.com/v4/latest/USD')
        if (fallbackRes.ok) {
            const fallbackData = await fallbackRes.json()
            if (fallbackData.rates?.VES) {
                const rate = fallbackData.rates.VES
                cachedRate = { rate, timestamp: Date.now() }
                return { rate, source: 'ExchangeRate-API v4 (BCV)' }
            }
        }
    } catch (error) {
        console.error('Error fetching exchange rate:', error)
    }

    // If cached rate exists but expired, still return it with a warning
    if (cachedRate) {
        return { rate: cachedRate.rate, source: 'cached (expired)' }
    }

    // Last resort fallback - should rarely happen
    return { rate: 1, source: 'fallback' }
}
