import { useState, useMemo } from 'react'

const BATTERY_CAPACITY = 82.56 // kWh
const CHARGING_EFFICIENCY = 0.90 // 90% efficiency (accounting for losses)
const MAX_AC_CHARGING = 7 // kW - BYD Seal Performance max AC charging
const MAX_DC_CHARGING = 150 // kW - BYD Seal Performance max DC charging

// Common charger speeds available in Indonesia
const CHARGER_SPEEDS = [
  { power: 7, label: '7 kW', type: 'AC (Home)', isAC: true, color: '#4CAF50' },
  { power: 11, label: '11 kW', type: 'AC Fast', isAC: true, color: '#8BC34A' },
  { power: 22, label: '22 kW', type: 'AC Fast', isAC: true, color: '#CDDC39' },
  { power: 50, label: '50 kW', type: 'DC Fast', isAC: false, color: '#FF9800' },
  { power: 150, label: '150 kW', type: 'DC Ultra Fast', isAC: false, color: '#FF5722' },
  { power: 180, label: '180 kW', type: 'DC Ultra Fast', isAC: false, color: '#F44336' },
  { power: 250, label: '250 kW', type: 'DC Ultra Fast', isAC: false, color: '#E91E63' },
]

function App() {
  const [currentSoC, setCurrentSoC] = useState(20)
  const [targetSoC, setTargetSoC] = useState(80)

  // Ensure target SoC is always >= current SoC
  const adjustedTargetSoC = Math.max(targetSoC, currentSoC)

  const calculations = useMemo(() => {
    const socDifference = adjustedTargetSoC - currentSoC
    const energyNeeded = (socDifference / 100) * BATTERY_CAPACITY
    const energyWithEfficiency = energyNeeded / CHARGING_EFFICIENCY

    const chargingTimes = CHARGER_SPEEDS.map(charger => {
      // Cap power based on car's maximum charging capability
      const maxPower = charger.isAC ? MAX_AC_CHARGING : MAX_DC_CHARGING
      const cappedPower = Math.min(charger.power, maxPower)

      // Account for charging curve - slower at higher SoC
      // Simplified: linear reduction from 100% speed at 0% SoC to 50% speed at 100% SoC
      const averageSoC = (currentSoC + adjustedTargetSoC) / 2
      const speedMultiplier = 1 - (averageSoC / 100) * 0.5 // Reduces speed by up to 50% at high SoC
      const effectivePower = cappedPower * speedMultiplier

      const hours = energyWithEfficiency / effectivePower
      const minutes = Math.round((hours % 1) * 60)
      const wholeHours = Math.floor(hours)

      return {
        ...charger,
        hours: wholeHours,
        minutes,
        totalMinutes: Math.round(hours * 60),
        effectivePower: Math.round(effectivePower * 10) / 10,
        cappedPower: cappedPower < charger.power,
        maxCarPower: maxPower,
      }
    })

    return {
      energyNeeded: Math.round(energyNeeded * 100) / 100,
      energyWithEfficiency: Math.round(energyWithEfficiency * 100) / 100,
      socDifference,
      chargingTimes,
    }
  }, [currentSoC, adjustedTargetSoC])

  const formatTime = (hours: number, minutes: number) => {
    if (hours === 0) return `${minutes} min`
    if (minutes === 0) return `${hours} hr`
    return `${hours} hr ${minutes} min`
  }

  return (
    <div className="min-h-screen bg-white py-6 sm:py-8 px-3 sm:px-4">
      <div className="max-w-4xl mx-auto w-full">
        <header className="text-center mb-8 sm:mb-10 px-2">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2 text-gray-900 break-words">
            EV Charging Calculator
          </h1>
          <p className="text-sm sm:text-base md:text-lg text-gray-600 break-words">
            BYD Seal Performance • {BATTERY_CAPACITY} kWh Battery
          </p>
        </header>

        <div className="bg-white p-4 sm:p-6 md:p-8 w-full">
          {/* Battery Visualization */}
          <div className="mb-8 md:mb-10">
            <div className="flex items-center justify-center mb-4">
              <div className="relative w-[200px] h-[80px] sm:w-[250px] sm:h-[100px] md:w-[300px] md:h-[120px] border-2 border-gray-400 rounded-lg bg-gray-100 overflow-hidden">
                <div
                  className="absolute top-0 h-full bg-green-500 z-10 transition-all duration-300"
                  style={{ width: `${currentSoC}%` }}
                />
                <div
                  className="absolute top-0 h-full bg-blue-500 z-20 opacity-70 transition-all duration-300"
                  style={{
                    width: `${adjustedTargetSoC - currentSoC}%`,
                    left: `${currentSoC}%`
                  }}
                />
              </div>
              <div className="w-[15px] h-[30px] sm:w-[18px] sm:h-[35px] md:w-5 md:h-10 bg-gray-400 rounded-r-md -ml-1"></div>
            </div>
            <div className="flex justify-between w-[200px] sm:w-[250px] md:w-[300px] mx-auto mt-2 font-medium text-gray-700 text-xs sm:text-sm md:text-base">
              <span>{currentSoC}%</span>
              <span>{adjustedTargetSoC}%</span>
            </div>
          </div>

          {/* SoC Controls */}
          <div className="mb-8 md:mb-10">
            <div className="mb-6 md:mb-8">
              <label className="flex justify-between items-center mb-3 flex-wrap gap-2 font-medium text-gray-800">
                <span className="text-base sm:text-lg">Current SoC</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={currentSoC}
                    onChange={(e) => {
                      const value = Math.max(0, Math.min(100, parseInt(e.target.value) || 0))
                      setCurrentSoC(value)
                      if (value > targetSoC) {
                        setTargetSoC(value)
                      }
                    }}
                    className="w-20 px-2 py-1 text-center border border-gray-300 rounded text-lg sm:text-xl font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-transparent"
                  />
                  <span className="text-lg sm:text-xl font-semibold text-gray-900">%</span>
                </div>
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={currentSoC}
                onChange={(e) => {
                  const value = parseInt(e.target.value)
                  setCurrentSoC(value)
                  if (value > targetSoC) {
                    setTargetSoC(value)
                  }
                }}
                className="slider"
              />
            </div>

            <div className="mb-6 md:mb-8">
              <label className="flex justify-between items-center mb-3 flex-wrap gap-2 font-medium text-gray-800">
                <span className="text-base sm:text-lg">Target SoC</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={currentSoC}
                    max="100"
                    value={adjustedTargetSoC}
                    onChange={(e) => {
                      const value = Math.max(currentSoC, Math.min(100, parseInt(e.target.value) || currentSoC))
                      setTargetSoC(value)
                    }}
                    className="w-20 px-2 py-1 text-center border border-gray-300 rounded text-lg sm:text-xl font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-transparent"
                  />
                  <span className="text-lg sm:text-xl font-semibold text-gray-900">%</span>
                </div>
              </label>
              <input
                type="range"
                min={currentSoC}
                max="100"
                value={adjustedTargetSoC}
                onChange={(e) => setTargetSoC(parseInt(e.target.value))}
                className="slider"
              />
            </div>
          </div>

          {/* Energy Calculation */}
          <div className="mb-8 md:mb-10">
            <div className="border-2 border-gray-300 p-6 sm:p-8 rounded-lg text-center">
              <div className="text-sm sm:text-base text-gray-600 mb-2 uppercase tracking-wide">
                Energy Needed
              </div>
              <div className="text-3xl sm:text-4xl md:text-5xl font-bold mb-2 text-gray-900">
                {calculations.energyNeeded} kWh
              </div>
              <div className="text-xs sm:text-sm text-gray-500">
                (Accounting for {Math.round((1 - CHARGING_EFFICIENCY) * 100)}% charging losses)
              </div>
            </div>
          </div>

          {/* Charging Times */}
          <div className="mb-8 md:mb-10">
            <h2 className="text-gray-900 mb-6 md:mb-8 text-xl sm:text-2xl font-semibold">Charging Time Estimates</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {calculations.chargingTimes.map((charger) => (
                <div key={charger.power} className="border border-gray-300 rounded-lg p-4 sm:p-5 text-center">
                  <div className="mb-3">
                    <div className="text-lg sm:text-xl font-semibold mb-1 break-words text-gray-900">
                      {charger.label}
                      {charger.cappedPower && (
                        <span className="block mt-1 text-xs sm:text-sm font-normal text-gray-500 leading-normal">
                          (capped at {charger.maxCarPower}kW)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 uppercase">{charger.type}</div>
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 break-words">
                    {formatTime(charger.hours, charger.minutes)}
                  </div>
                  <div className="text-xs sm:text-sm text-gray-600">
                    <div>Effective: ~{charger.effectivePower} kW</div>
                    {charger.cappedPower && (
                      <div className="mt-2 text-xs sm:text-sm text-orange-600 font-medium">
                        Car limited to {charger.maxCarPower}kW max
                      </div>
                    )}
                    <div className="mt-2 text-xs italic text-gray-500">
                      (Speed reduces at higher SoC)
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Additional Info */}
          <div className="mt-8">
            <div className="border border-gray-300 rounded-lg p-4 sm:p-5">
              <h3 className="text-gray-900 mt-0 mb-3 text-base sm:text-lg font-semibold">Tips</h3>
              <ul className="m-0 pl-5 text-gray-600 text-sm space-y-1.5">
                <li>BYD Seal Performance supports max 7kW AC and 150kW DC charging</li>
                <li>Charging speed decreases as battery SoC increases (especially above 80%)</li>
                <li>DC fast chargers (50kW+) are best for quick top-ups</li>
                <li>AC chargers (7kW max) are ideal for overnight charging</li>
                <li>Actual charging time may vary based on temperature and battery condition</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
