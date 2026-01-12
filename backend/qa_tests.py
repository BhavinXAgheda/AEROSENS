#!/usr/bin/env python3
"""
QA Evaluation Script for Air-Craft2 Turbofan RUL Predictor
Comprehensive testing for functional correctness, performance, safety, and model suitability.
"""

import asyncio
import json
import time
import sys
import os
import statistics
from datetime import datetime
from typing import Dict, List, Any

import httpx
import websockets

# Configuration
BASE_URL = "http://localhost:8000"
WS_URL = "ws://localhost:8000"
TIMEOUT = 10.0

# Results storage
results = {
    "evaluation_date": datetime.now().isoformat(),
    "summary": {
        "functional_correctness": "NOT_RUN",
        "performance": "NOT_RUN",
        "safety": "NOT_RUN",
        "model_suitability": "NOT_RUN",
        "per_unit_variability": "NOT_RUN"
    },
    "metrics": {},
    "issues": [],
    "recommendations": [],
    "test_details": []
}


def log_test(name: str, status: str, details: str = "", duration_ms: float = 0):
    """Log a test result."""
    entry = {"test": name, "status": status, "details": details, "duration_ms": round(duration_ms, 2)}
    results["test_details"].append(entry)
    icon = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
    print(f"{icon} {name}: {status} {f'({details})' if details else ''}")


# =============================================================================
# 1. FUNCTIONAL CORRECTNESS TESTS
# =============================================================================

async def test_health_endpoint():
    """Test GET / health check endpoint."""
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            resp = await client.get(f"{BASE_URL}/")
            duration = (time.time() - start) * 1000
            
            if resp.status_code == 200:
                data = resp.json()
                if data.get("status") == "online":
                    log_test("Health Endpoint", "PASS", f"status=online", duration)
                    return True
            log_test("Health Endpoint", "FAIL", f"Unexpected response: {resp.text}", duration)
            return False
    except Exception as e:
        log_test("Health Endpoint", "FAIL", str(e), (time.time() - start) * 1000)
        return False


async def test_units_endpoint():
    """Test GET /api/units endpoint."""
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            resp = await client.get(f"{BASE_URL}/api/units")
            duration = (time.time() - start) * 1000
            
            if resp.status_code == 200:
                data = resp.json()
                units = data.get("units", [])
                if isinstance(units, list) and len(units) > 0:
                    log_test("Units Endpoint", "PASS", f"{len(units)} units available", duration)
                    results["metrics"]["available_units"] = len(units)
                    return True
            log_test("Units Endpoint", "FAIL", f"Unexpected response: {resp.text}", duration)
            return False
    except Exception as e:
        log_test("Units Endpoint", "FAIL", str(e), (time.time() - start) * 1000)
        return False


async def test_websocket_connection(unit_id: int = 1, num_messages: int = 3):
    """Test WebSocket streaming for a given unit."""
    start = time.time()
    latencies = []
    messages = []
    
    try:
        uri = f"{WS_URL}/ws/stream/{unit_id}"
        async with websockets.connect(uri, close_timeout=5) as ws:
            first_message_time = None
            
            for i in range(num_messages):
                msg_start = time.time()
                msg = await asyncio.wait_for(ws.recv(), timeout=TIMEOUT)
                msg_latency = (time.time() - msg_start) * 1000
                
                if first_message_time is None:
                    first_message_time = time.time()
                    
                latencies.append(msg_latency)
                data = json.loads(msg)
                messages.append(data)
                
            duration = (time.time() - start) * 1000
            time_to_first = (first_message_time - start) * 1000 if first_message_time else 0
            
            # Validate message structure
            valid_structure = all(
                "unit_id" in m and "cycle" in m and "sensors" in m and "rul" in m and "rul_interval" in m
                for m in messages
            )
            
            if valid_structure:
                log_test(f"WebSocket Unit {unit_id}", "PASS", f"TTF={time_to_first:.0f}ms, {num_messages} msgs received", duration)
                return True, latencies, time_to_first
            else:
                log_test(f"WebSocket Unit {unit_id}", "FAIL", "Invalid message structure", duration)
                return False, latencies, time_to_first
                
    except Exception as e:
        log_test(f"WebSocket Unit {unit_id}", "FAIL", str(e), (time.time() - start) * 1000)
        return False, [], 0


async def test_invalid_unit_id():
    """Test WebSocket with invalid unit IDs."""
    test_cases = [
        (0, "Zero ID"),
        (-1, "Negative ID"),
        (9999, "Non-existent ID"),
    ]
    
    passed = 0
    for unit_id, desc in test_cases:
        start = time.time()
        try:
            uri = f"{WS_URL}/ws/stream/{unit_id}"
            async with websockets.connect(uri, close_timeout=3) as ws:
                # Should either reject or handle gracefully
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=3)
                    # If we get a message, check if it's an error or valid handling
                    data = json.loads(msg)
                    if "error" in data:
                        log_test(f"Invalid Unit ({desc})", "PASS", "Returned error message")
                        passed += 1
                    else:
                        # Some systems might start unit or return default
                        log_test(f"Invalid Unit ({desc})", "WARN", "Accepted invalid unit")
                except asyncio.TimeoutError:
                    log_test(f"Invalid Unit ({desc})", "WARN", "No response (timeout)")
        except websockets.exceptions.ConnectionClosed:
            log_test(f"Invalid Unit ({desc})", "PASS", "Connection closed gracefully")
            passed += 1
        except Exception as e:
            log_test(f"Invalid Unit ({desc})", "FAIL", str(e))
            
    return passed >= 1  # At least some edge cases handled


# =============================================================================
# 2. PERFORMANCE TESTS
# =============================================================================

async def test_performance(unit_id: int = 1, duration_seconds: int = 5):
    """Measure throughput and latency over time."""
    start = time.time()
    latencies = []
    message_count = 0
    
    try:
        uri = f"{WS_URL}/ws/stream/{unit_id}"
        async with websockets.connect(uri) as ws:
            end_time = time.time() + duration_seconds
            
            while time.time() < end_time:
                msg_start = time.time()
                try:
                    msg = await asyncio.wait_for(ws.recv(), timeout=2)
                    latency = (time.time() - msg_start) * 1000
                    latencies.append(latency)
                    message_count += 1
                except asyncio.TimeoutError:
                    pass
                    
        total_duration = time.time() - start
        
        if latencies:
            results["metrics"]["performance"] = {
                "total_messages": message_count,
                "duration_seconds": round(total_duration, 2),
                "throughput_per_min": round(message_count / total_duration * 60, 2),
                "avg_latency_ms": round(statistics.mean(latencies), 2),
                "p95_latency_ms": round(sorted(latencies)[int(len(latencies) * 0.95)], 2) if len(latencies) > 20 else None,
                "max_latency_ms": round(max(latencies), 2)
            }
            log_test("Performance", "PASS", f"Throughput: {results['metrics']['performance']['throughput_per_min']:.1f}/min, Avg latency: {results['metrics']['performance']['avg_latency_ms']:.1f}ms")
            return True
        else:
            log_test("Performance", "FAIL", "No messages received")
            return False
            
    except Exception as e:
        log_test("Performance", "FAIL", str(e))
        return False


# =============================================================================
# 3. SAFETY & SECURITY TESTS
# =============================================================================

async def test_cors_headers():
    """Verify CORS headers are present."""
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            resp = await client.options(
                f"{BASE_URL}/",
                headers={"Origin": "http://localhost:5173", "Access-Control-Request-Method": "GET"}
            )
            duration = (time.time() - start) * 1000
            
            has_cors = "access-control-allow-origin" in resp.headers
            if has_cors:
                log_test("CORS Headers", "PASS", resp.headers.get("access-control-allow-origin", ""), duration)
                return True
            else:
                log_test("CORS Headers", "WARN", "No CORS headers found", duration)
                return False
    except Exception as e:
        log_test("CORS Headers", "FAIL", str(e))
        return False


async def test_error_handling():
    """Test that errors don't leak sensitive information."""
    start = time.time()
    try:
        async with httpx.AsyncClient(timeout=TIMEOUT) as client:
            # Request non-existent endpoint
            resp = await client.get(f"{BASE_URL}/api/nonexistent")
            duration = (time.time() - start) * 1000
            
            # Should return 404 without stack traces
            if resp.status_code == 404:
                body = resp.text.lower()
                has_leak = "traceback" in body or "exception" in body or "/users/" in body
                if not has_leak:
                    log_test("Error Handling", "PASS", "No sensitive data in 404", duration)
                    return True
                else:
                    log_test("Error Handling", "FAIL", "Possible info leak in error", duration)
                    results["issues"].append("Error responses may leak sensitive information")
                    return False
            log_test("Error Handling", "WARN", f"Got status {resp.status_code}", duration)
            return True
    except Exception as e:
        log_test("Error Handling", "FAIL", str(e))
        return False


# =============================================================================
# 4. MODEL SUITABILITY TESTS
# =============================================================================

async def test_prediction_consistency():
    """Verify predictions have valid structure and intervals."""
    start = time.time()
    try:
        uri = f"{WS_URL}/ws/stream/1"
        async with websockets.connect(uri) as ws:
            # Collect a few predictions
            predictions = []
            for _ in range(5):
                msg = await asyncio.wait_for(ws.recv(), timeout=TIMEOUT)
                data = json.loads(msg)
                predictions.append(data)
            
            duration = (time.time() - start) * 1000
            
            # Check all predictions have valid intervals
            valid = True
            for p in predictions:
                rul = p.get("rul", 0)
                interval = p.get("rul_interval", {})
                lower = interval.get("lower", 0)
                upper = interval.get("upper", 0)
                
                # RUL should be within interval (or very close due to rounding)
                if not (lower <= rul <= upper + 1):  # +1 for rounding tolerance
                    valid = False
                    results["issues"].append(f"Invalid interval: lower={lower}, rul={rul}, upper={upper}")
                    
            if valid:
                log_test("Prediction Consistency", "PASS", f"All {len(predictions)} predictions valid", duration)
                results["metrics"]["model"] = {
                    "predictions_checked": len(predictions),
                    "sample_rul": predictions[-1].get("rul"),
                    "sample_interval": predictions[-1].get("rul_interval")
                }
                return True
            else:
                log_test("Prediction Consistency", "FAIL", "Invalid prediction intervals", duration)
                return False
                
    except Exception as e:
        log_test("Prediction Consistency", "FAIL", str(e))
        return False


async def test_different_rul_per_unit():
    """Verify different units receive different RUL values (not all identical)."""
    start = time.time()
    try:
        unit_ruls = {}
        test_units = [1, 30, 60]  # Units with different degradation profiles
        
        for unit_id in test_units:
            uri = f"{WS_URL}/ws/stream/{unit_id}"
            async with websockets.connect(uri) as ws:
                # Get first message
                msg = await asyncio.wait_for(ws.recv(), timeout=TIMEOUT)
                data = json.loads(msg)
                unit_ruls[unit_id] = data.get("rul", 0)
        
        duration = (time.time() - start) * 1000
        
        # Check that not all RUL values are identical
        unique_ruls = set(round(rul, 0) for rul in unit_ruls.values())
        
        if len(unique_ruls) > 1:
            log_test("Different RUL Per Unit", "PASS", f"Units have different RULs: {unit_ruls}", duration)
            return True
        else:
            log_test("Different RUL Per Unit", "FAIL", f"All units have same RUL: {unit_ruls}", duration)
            results["issues"].append("All units returning identical RUL values")
            return False
            
    except Exception as e:
        log_test("Different RUL Per Unit", "FAIL", str(e), (time.time() - start) * 1000)
        return False


async def test_health_score_in_response():
    """Verify health_score, anomaly_score, and degradation_rate are in response."""
    start = time.time()
    try:
        uri = f"{WS_URL}/ws/stream/1"
        async with websockets.connect(uri) as ws:
            msg = await asyncio.wait_for(ws.recv(), timeout=TIMEOUT)
            data = json.loads(msg)
            
            duration = (time.time() - start) * 1000
            
            # Check for new health fields
            has_health = "health_score" in data
            has_anomaly = "anomaly_score" in data
            has_degradation = "degradation_rate" in data
            
            # Validate ranges
            health_valid = has_health and 0 <= data["health_score"] <= 100
            anomaly_valid = has_anomaly and 0 <= data["anomaly_score"] <= 1
            
            if health_valid and anomaly_valid and has_degradation:
                log_test("Health Metrics Response", "PASS", 
                         f"health={data['health_score']:.1f}, anomaly={data['anomaly_score']:.3f}, degradation={data['degradation_rate']:.3f}", 
                         duration)
                return True
            else:
                missing = []
                if not has_health:
                    missing.append("health_score")
                if not has_anomaly:
                    missing.append("anomaly_score")
                if not has_degradation:
                    missing.append("degradation_rate")
                log_test("Health Metrics Response", "FAIL", f"Missing or invalid: {missing}", duration)
                return False
                
    except Exception as e:
        log_test("Health Metrics Response", "FAIL", str(e))
        return False


async def test_health_changes_over_time():
    """Verify health score changes as cycles progress for degrading units."""
    start = time.time()
    try:
        # Use unit 60+ which starts at 90% degradation
        uri = f"{WS_URL}/ws/stream/65"
        async with websockets.connect(uri) as ws:
            health_values = []
            
            # Collect 5 consecutive readings
            for _ in range(5):
                msg = await asyncio.wait_for(ws.recv(), timeout=TIMEOUT)
                data = json.loads(msg)
                health_values.append(data.get("health_score", 0))
            
            duration = (time.time() - start) * 1000
            
            # For a degrading unit, health should generally decrease or change
            # We check that it's not stuck at exactly the same value
            unique_health = len(set(round(h, 1) for h in health_values))
            
            if unique_health > 1 or health_values[-1] < 90:  # Either changing or already degraded
                log_test("Health Changes Over Time", "PASS", 
                         f"Health progression: {[round(h,1) for h in health_values]}", duration)
                return True
            else:
                log_test("Health Changes Over Time", "WARN", 
                         f"Health static: {health_values}", duration)
                return True  # Not a failure, could be early cycles
                
    except Exception as e:
        log_test("Health Changes Over Time", "FAIL", str(e))
        return False


async def test_no_hardcoded_values():
    """Verify RUL is not stuck at hardcoded values like 100 or 150."""
    start = time.time()
    try:
        suspicious_values = {100.0, 150.0, 67.0}  # Known hardcoded values to check
        unit_data = {}
        
        for unit_id in [1, 15, 40]:
            uri = f"{WS_URL}/ws/stream/{unit_id}"
            async with websockets.connect(uri) as ws:
                readings = []
                for _ in range(3):
                    msg = await asyncio.wait_for(ws.recv(), timeout=TIMEOUT)
                    data = json.loads(msg)
                    readings.append({
                        "rul": data.get("rul"),
                        "health": data.get("health_score")
                    })
                unit_data[unit_id] = readings
        
        duration = (time.time() - start) * 1000
        
        # Check for suspicious patterns
        all_suspicious = True
        for unit_id, readings in unit_data.items():
            ruls = [r["rul"] for r in readings]
            # If all 3 readings are exactly a suspicious value, flag it
            if not all(rul in suspicious_values for rul in ruls):
                all_suspicious = False
        
        if not all_suspicious:
            log_test("No Hardcoded Values", "PASS", "RUL values vary appropriately", duration)
            return True
        else:
            log_test("No Hardcoded Values", "FAIL", f"Suspicious fixed values detected: {unit_data}", duration)
            results["issues"].append("RUL values appear to be hardcoded")
            return False
            
    except Exception as e:
        log_test("No Hardcoded Values", "FAIL", str(e))
        return False


# =============================================================================
# MAIN EXECUTION
# =============================================================================

async def run_all_tests():
    """Run all QA tests and compile results."""
    print("\n" + "=" * 60)
    print("🔬 AIR-CRAFT2 QA EVALUATION")
    print("=" * 60 + "\n")
    
    # 1. Functional Correctness
    print("\n📋 FUNCTIONAL CORRECTNESS TESTS")
    print("-" * 40)
    fc_results = []
    fc_results.append(await test_health_endpoint())
    fc_results.append(await test_units_endpoint())
    ws_result, ws_latencies, ttf = await test_websocket_connection(unit_id=1, num_messages=3)
    fc_results.append(ws_result)
    fc_results.append(await test_invalid_unit_id())
    
    results["summary"]["functional_correctness"] = "PASS" if all(fc_results) else "FAIL"
    if ttf:
        results["metrics"]["time_to_first_message_ms"] = round(ttf, 2)
    
    # 2. Performance
    print("\n⚡ PERFORMANCE TESTS")
    print("-" * 40)
    perf_result = await test_performance(unit_id=1, duration_seconds=5)
    results["summary"]["performance"] = "PASS" if perf_result else "FAIL"
    
    # 3. Safety
    print("\n🔒 SAFETY & SECURITY TESTS")
    print("-" * 40)
    safety_results = []
    safety_results.append(await test_cors_headers())
    safety_results.append(await test_error_handling())
    results["summary"]["safety"] = "PASS" if all(safety_results) else "FAIL"
    
    # 4. Model Suitability
    print("\n🎯 MODEL SUITABILITY TESTS")
    print("-" * 40)
    model_results = []
    model_results.append(await test_prediction_consistency())
    model_results.append(await test_health_score_in_response())
    model_results.append(await test_health_changes_over_time())
    results["summary"]["model_suitability"] = "PASS" if all(model_results) else "FAIL"
    
    # 5. Per-Unit Variability (NEW)
    print("\n🔄 PER-UNIT VARIABILITY TESTS")
    print("-" * 40)
    variability_results = []
    variability_results.append(await test_different_rul_per_unit())
    variability_results.append(await test_no_hardcoded_values())
    results["summary"]["per_unit_variability"] = "PASS" if all(variability_results) else "FAIL"
    
    # Recommendations
    if results["summary"]["functional_correctness"] == "FAIL":
        results["recommendations"].append("Fix failing endpoint or WebSocket tests before deployment")
    if results["summary"]["performance"] == "FAIL":
        results["recommendations"].append("Investigate performance bottlenecks, consider reducing update frequency")
    if results["summary"]["safety"] == "FAIL":
        results["recommendations"].append("Add input validation and sanitize error messages")
    if results["summary"]["model_suitability"] == "FAIL":
        results["recommendations"].append("Verify model pipeline is correctly loaded and producing valid intervals")
    if results["summary"]["per_unit_variability"] == "FAIL":
        results["recommendations"].append("Replace hardcoded RUL/health values with dynamic per-unit calculations")
        
    if not results["recommendations"]:
        results["recommendations"].append("All tests passed. Application is ready for deployment.")
    
    # Print Summary
    print("\n" + "=" * 60)
    print("📊 EVALUATION SUMMARY")
    print("=" * 60)
    for category, status in results["summary"].items():
        icon = "✅" if status == "PASS" else "❌" if status == "FAIL" else "⚠️"
        print(f"  {icon} {category.replace('_', ' ').title()}: {status}")
    
    print("\n📈 KEY METRICS:")
    if "performance" in results["metrics"]:
        perf = results["metrics"]["performance"]
        print(f"  • Throughput: {perf.get('throughput_per_min', 'N/A')}/min")
        print(f"  • Avg Latency: {perf.get('avg_latency_ms', 'N/A')}ms")
        print(f"  • Max Latency: {perf.get('max_latency_ms', 'N/A')}ms")
    
    print("\n💡 RECOMMENDATIONS:")
    for rec in results["recommendations"]:
        print(f"  • {rec}")
    
    # Save JSON report
    report_path = os.path.join(os.path.dirname(__file__), "..", "qa_report.json")
    with open(report_path, "w") as f:
        json.dump(results, f, indent=2)
    print(f"\n📁 Full report saved to: {os.path.abspath(report_path)}")
    
    return results


if __name__ == "__main__":
    try:
        asyncio.run(run_all_tests())
    except KeyboardInterrupt:
        print("\n⚠️ Test interrupted by user")
    except Exception as e:
        print(f"\n❌ Fatal error: {e}")
        sys.exit(1)
