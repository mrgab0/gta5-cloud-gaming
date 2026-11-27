"""CLI Tool to manage Cloud Gaming GPU instances on TensorDock."""

import argparse
import json
import os
import sys
from pathlib import Path
from tensordock_api import TensorDockClient, TensorDockError

CONFIG_FILE = Path(__file__).parent / "config.json"


def load_client() -> TensorDockClient:
    api_key = os.environ.get("TENSORDOCK_API_KEY")
    api_token = os.environ.get("TENSORDOCK_API_TOKEN")

    if not api_key or not api_token:
        if CONFIG_FILE.exists():
            with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                api_key = data.get("api_key")
                api_token = data.get("api_token")

    if not api_key or not api_token or api_key.startswith("YOUR_"):
        print("[ERROR] Missing TensorDock credentials.")
        print("Please configure orchestrator/config.json or set:")
        print("  $env:TENSORDOCK_API_KEY = 'your_key'")
        print("  $env:TENSORDOCK_API_TOKEN = 'your_token'")
        sys.exit(1)

    return TensorDockClient(api_key=api_key, api_token=api_token)


def cmd_list(args: argparse.Namespace) -> None:
    client = load_client()
    try:
        instances = client.list_instances()
        if not instances:
            print("[INFO] No instances found.")
            return

        print("\n=== Active / Saved Cloud Gaming Instances ===")
        print(f"{'ID':<25} {'Name':<20} {'Status':<12} {'IP Address':<18} {'Cost/hr'}")
        print("-" * 85)
        for inst in instances:
            srv_id = inst.get("id", "N/A")
            name = inst.get("name", "N/A")
            status = inst.get("status", "unknown")
            ip = inst.get("ip", inst.get("external_ip", "Pending"))
            cost = inst.get("cost_per_hour", "N/A")
            print(f"{srv_id:<25} {name:<20} {status:<12} {ip:<18} {cost}")
        print("-" * 85)
    except TensorDockError as exc:
        print(f"[ERROR] API call failed: {exc}")
        sys.exit(1)


def cmd_launch(args: argparse.Namespace) -> None:
    client = load_client()
    print(f"[+] Deploying Cloud Gaming Instance: '{args.name}'...")
    print(f"    GPU: {args.gpu} x{args.gpu_count}")
    print(f"    Specs: {args.vcpus} vCPUs, {args.ram}GB RAM, {args.storage}GB SSD")
    print(f"    OS: {args.os}")

    try:
        res = client.deploy_windows_host(
            name=args.name,
            gpu_model=args.gpu,
            gpu_count=args.gpu_count,
            vcpus=args.vcpus,
            ram_gb=args.ram,
            storage_gb=args.storage,
            operating_system=args.os,
        )
        print("[SUCCESS] Instance successfully provisioned!")
        print(json.dumps(res, indent=2))
        print("\nNext steps:")
        print("1. Wait ~2 minutes for Windows first-boot.")
        print("2. Run 'python deploy.py list' to check the Public IP.")
        print("3. Connect via RDP and run 'host-setup/setup-host.ps1'.")
    except TensorDockError as exc:
        print(f"[ERROR] Deployment failed: {exc}")
        sys.exit(1)


def cmd_stop(args: argparse.Namespace) -> None:
    client = load_client()
    print(f"[+] Stopping instance {args.id} to stop compute charges...")
    try:
        res = client.stop_instance(args.id)
        print(f"[OK] Instance stopped. Storage volume preserved.")
        print(json.dumps(res, indent=2))
    except TensorDockError as exc:
        print(f"[ERROR] Failed to stop instance: {exc}")
        sys.exit(1)


def cmd_start(args: argparse.Namespace) -> None:
    client = load_client()
    print(f"[+] Starting instance {args.id}...")
    try:
        res = client.start_instance(args.id)
        print(f"[OK] Instance starting.")
        print(json.dumps(res, indent=2))
    except TensorDockError as exc:
        print(f"[ERROR] Failed to start instance: {exc}")
        sys.exit(1)


def cmd_destroy(args: argparse.Namespace) -> None:
    client = load_client()
    confirm = input(f"Are you sure you want to PERMANENTLY DESTROY instance {args.id}? (y/N): ")
    if confirm.strip().lower() != "y":
        print("[ABORTED] Operation canceled.")
        return

    print(f"[+] Destroying instance {args.id}...")
    try:
        res = client.destroy_instance(args.id)
        print(f"[OK] Instance destroyed.")
        print(json.dumps(res, indent=2))
    except TensorDockError as exc:
        print(f"[ERROR] Failed to destroy instance: {exc}")
        sys.exit(1)


def main() -> None:
    parser = argparse.ArgumentParser(description="Cloud Gaming Host Orchestrator for TensorDock")
    subparsers = parser.add_subparsers(dest="command", required=True)

    # list
    sub_list = subparsers.add_parser("list", help="List all instances")
    sub_list.set_defaults(func=cmd_list)

    # launch
    sub_launch = subparsers.add_parser("launch", help="Deploy a new Windows gaming host")
    sub_launch.add_argument("--name", default="gta5-gaming-node", help="Server name identifier")
    sub_launch.add_argument("--gpu", default="rtx3060", help="GPU model (e.g. rtx3060, rtx3070, rtx3080)")
    sub_launch.add_argument("--gpu-count", type=int, default=1, help="Number of GPUs")
    sub_launch.add_argument("--vcpus", type=int, default=4, help="CPU Cores")
    sub_launch.add_argument("--ram", type=int, default=16, help="RAM in GB")
    sub_launch.add_argument("--storage", type=int, default=150, help="SSD Storage in GB (GTA V needs ~110GB)")
    sub_launch.add_argument("--os", default="Windows Server 2022 Datacenter", help="Operating System")
    sub_launch.set_defaults(func=cmd_launch)

    # stop
    sub_stop = subparsers.add_parser("stop", help="Stop instance (preserves SSD, stops compute cost)")
    sub_stop.add_argument("--id", required=True, help="Server ID")
    sub_stop.set_defaults(func=cmd_stop)

    # start
    sub_start = subparsers.add_parser("start", help="Start stopped instance")
    sub_start.add_argument("--id", required=True, help="Server ID")
    sub_start.set_defaults(func=cmd_start)

    # destroy
    sub_destroy = subparsers.add_parser("destroy", help="Permanently delete instance")
    sub_destroy.add_argument("--id", required=True, help="Server ID")
    sub_destroy.set_defaults(func=cmd_destroy)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
