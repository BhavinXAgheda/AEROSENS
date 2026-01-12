import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Sidebar } from '../components/layout/Sidebar';
import { TopBar } from '../components/layout/TopBar';
import { FleetKPIs } from '../components/fleet/FleetKPIs';
import { HealthDistribution, RULDistribution } from '../components/fleet/DistributionCharts';
import { MaintenanceChart } from '../components/fleet/MaintenanceChart';
import { EngineFleetTable } from '../components/fleet/EngineFleetTable';
import { InsightsPanel } from '../components/insights/InsightsPanel';
import { MainChart } from '../components/dashboard/MainChart';

export default function Dashboard() {
    // Fleet Overview State
    const [fleetOverview, setFleetOverview] = useState(null);
    const [fleetEngines, setFleetEngines] = useState([]);
    const [loadingFleet, setLoadingFleet] = useState(true);

    // Selected Engine State
    const [selectedEngine, setSelectedEngine] = useState(null);
    const [isConnected, setIsConnected] = useState(false);
    const [latestData, setLatestData] = useState(null);
    const [history, setHistory] = useState([]);

    const wsRef = useRef(null);
    const maxHistory = 50;
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    // Fetch fleet overview data
    const fetchFleetData = useCallback(async () => {
        try {
            const [overviewRes, enginesRes] = await Promise.all([
                fetch('/api/fleet/overview'),
                fetch('/api/fleet/engines')
            ]);

            if (overviewRes.status === 503 || enginesRes.status === 503) {
                console.log("System warming up, retrying in 2s...");
                setTimeout(fetchFleetData, 2000);
                return;
            }

            const overviewData = await overviewRes.json();
            const enginesData = await enginesRes.json();

            setFleetOverview(overviewData);
            setFleetEngines(enginesData.engines || []);
            setLoadingFleet(false);

            // Auto-select first critical engine, or first engine if none critical
            if (!selectedEngine && enginesData.engines?.length > 0) {
                const critical = enginesData.engines.find(e => e.maintenance_status === 'critical');
                setSelectedEngine(critical?.id || enginesData.engines[0].id);
            }
        } catch (err) {
            console.error("Failed to fetch fleet data:", err);
            // Retry on error too, just in case
            setTimeout(fetchFleetData, 5000);
        }
    }, [selectedEngine]);

    // Initial load and periodic refresh
    useEffect(() => {
        fetchFleetData();

        // Refresh fleet data every 10 seconds
        const interval = setInterval(fetchFleetData, 10000);
        return () => clearInterval(interval);
    }, [fetchFleetData]);

    // WebSocket connection for selected engine
    useEffect(() => {
        if (!selectedEngine) return;

        // Close existing connection
        if (wsRef.current) {
            wsRef.current.close();
        }

        // Connect WebSocket
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws/stream/${selectedEngine}`;
        console.log("Connecting to", wsUrl);
        wsRef.current = new WebSocket(wsUrl);

        wsRef.current.onopen = () => {
            setIsConnected(true);
            setHistory([]); // Reset history on new connection
        };

        wsRef.current.onmessage = (event) => {
            const data = JSON.parse(event.data);
            setLatestData(data);

            setHistory(prev => {
                const newItem = {
                    cycle: data.cycle,
                    rul: data.rul,
                    rul_lower: data.rul_interval?.lower,
                    rul_upper: data.rul_interval?.upper,
                    health_score: data.health_score,
                    sensors: data.sensors
                };
                const newHistory = [...prev, newItem];
                if (newHistory.length > maxHistory) return newHistory.slice(newHistory.length - maxHistory);
                return newHistory;
            });
        };

        wsRef.current.onclose = () => {
            setIsConnected(false);
        };

        return () => {
            if (wsRef.current) wsRef.current.close();
        };
    }, [selectedEngine]);

    // Handle engine selection
    const handleSelectEngine = (engineId) => {
        setSelectedEngine(engineId);
        setLatestData(null);
        setHistory([]);
    };

    return (
        <div className="flex min-h-screen text-trading-text font-sans relative overflow-hidden">
            {/* Sidebar (Fixed Floating) */}
            <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-h-screen transition-all duration-300 ml-0 md:ml-[290px] mr-4">
                {/* Top Bar (Fixed Floating) */}
                <TopBar
                    connected={isConnected}
                    unitCount={fleetOverview?.total_engines || 0}
                    onMenuClick={() => setIsSidebarOpen(true)}
                />

                {/* Dashboard Content - Starts below TopBar */}
                <main className="flex-1 pb-6 mt-[100px] overflow-y-auto custom-scrollbar">

                    {/* Fleet KPIs */}
                    <FleetKPIs data={fleetOverview} />

                    {/* Distribution Charts Row */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                        <HealthDistribution data={fleetOverview?.health_distribution} />
                        <RULDistribution data={fleetOverview?.rul_distribution} />
                        <MaintenanceChart statusCounts={fleetOverview?.status_counts} />
                    </div>

                    {/* Main Section: Fleet Table + Insights Panel */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                        {/* Fleet Table - 2/3 width */}
                        <div className="lg:col-span-2 h-[400px]">
                            <EngineFleetTable
                                engines={fleetEngines}
                                selectedEngine={selectedEngine}
                                onSelectEngine={handleSelectEngine}
                                loading={loadingFleet}
                            />
                        </div>

                        {/* Insights Panel - 1/3 width */}
                        <div className="lg:col-span-1 h-[400px]">
                            <InsightsPanel
                                engine={latestData}
                                history={history}
                            />
                        </div>
                    </div>

                    {/* RUL Trend Chart for Selected Engine */}
                    {selectedEngine && history.length > 0 && (
                        <div className="mt-6">
                            <MainChart data={history} unitId={selectedEngine} />
                        </div>
                    )}

                </main>
            </div>
        </div>
    );
}
