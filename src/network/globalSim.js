/**
 * 1,000-Node Decentralized Global Custodian Network Simulator.
 * Models 1,000 geographically, legally, and technically diverse nodes across
 * 6 continents and 5 operating systems to demonstrate the real-world effect of
 * decentralized IT-BFT + Shamir scaling against nation-state seizures,
 * single-OS zero-days, and coordinated cyberattacks.
 */

const REGIONS = [
  {
    id: "na",
    name: "North America",
    count: 220,
    hubs: [
      { city: "New York", lon: -74.0, lat: 40.7 },
      { city: "San Francisco", lon: -122.4, lat: 37.7 },
      { city: "Toronto", lon: -79.4, lat: 43.7 },
      { city: "Chicago", lon: -87.6, lat: 41.9 },
      { city: "Dallas", lon: -96.8, lat: 32.8 },
      { city: "Mexico City", lon: -99.1, lat: 19.4 },
    ],
  },
  {
    id: "eu",
    name: "Europe",
    count: 230,
    hubs: [
      { city: "Zurich", lon: 8.5, lat: 47.4 },
      { city: "London", lon: -0.1, lat: 51.5 },
      { city: "Frankfurt", lon: 8.7, lat: 50.1 },
      { city: "Stockholm", lon: 18.1, lat: 59.3 },
      { city: "Amsterdam", lon: 4.9, lat: 52.4 },
      { city: "Madrid", lon: -3.7, lat: 40.4 },
      { city: "Warsaw", lon: 21.0, lat: 52.2 },
    ],
  },
  {
    id: "asia",
    name: "Asia-Pacific",
    count: 240,
    hubs: [
      { city: "Tokyo", lon: 139.7, lat: 35.7 },
      { city: "Singapore", lon: 103.8, lat: 1.3 },
      { city: "Seoul", lon: 127.0, lat: 37.5 },
      { city: "Mumbai", lon: 72.9, lat: 19.1 },
      { city: "Taipei", lon: 121.5, lat: 25.0 },
      { city: "Bangkok", lon: 100.5, lat: 13.8 },
      { city: "Dubai", lon: 55.3, lat: 25.2 },
    ],
  },
  {
    id: "sa",
    name: "South America",
    count: 110,
    hubs: [
      { city: "Sao Paulo", lon: -46.6, lat: -23.5 },
      { city: "Buenos Aires", lon: -58.4, lat: -34.6 },
      { city: "Santiago", lon: -70.7, lat: -33.4 },
      { city: "Bogota", lon: -74.1, lat: 4.7 },
    ],
  },
  {
    id: "af",
    name: "Africa",
    count: 110,
    hubs: [
      { city: "Johannesburg", lon: 28.0, lat: -26.2 },
      { city: "Lagos", lon: 3.4, lat: 6.5 },
      { city: "Nairobi", lon: 36.8, lat: -1.3 },
      { city: "Cairo", lon: 31.2, lat: 30.0 },
      { city: "Casablanca", lon: -7.6, lat: 33.6 },
    ],
  },
  {
    id: "oc",
    name: "Oceania",
    count: 90,
    hubs: [
      { city: "Sydney", lon: 151.2, lat: -33.9 },
      { city: "Melbourne", lon: 144.9, lat: -37.8 },
      { city: "Auckland", lon: 174.8, lat: -36.8 },
      { city: "Perth", lon: 115.9, lat: -31.9 },
    ],
  },
];

const OS_TYPES = ["OpenBSD", "seL4", "Hardened Linux", "FreeBSD", "Illumos"];

// Deterministic pseudo-random jitter so the 1,000-node map layout stays crisp & consistent
function seededRand(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export class GlobalNetworkSimulator {
  constructor() {
    this.totalNodes = 1000;
    this.bftQuorum = 667; // > 2/3 honest supermajority
    this.shamirThreshold = 501; // > 50% required to reconstruct any secret
    this.nodes = [];
    this.activeScenario = "HEALTHY";
    this.lastConsensusTest = null;
    this._buildNodes();
  }

  _buildNodes() {
    const rand = seededRand(42077);
    let idx = 1;
    this.nodes = [];

    for (const region of REGIONS) {
      for (let i = 0; i < region.count; i++) {
        const hub = region.hubs[i % region.hubs.length];
        const lon = Math.max(-175, Math.min(175, hub.lon + (rand() - 0.5) * 14));
        const lat = Math.max(-55, Math.min(70, hub.lat + (rand() - 0.5) * 10));
        this.nodes.push({
          id: idx,
          regionId: region.id,
          regionName: region.name,
          city: hub.city,
          os: OS_TYPES[(idx + i) % OS_TYPES.length],
          lon: Number(lon.toFixed(2)),
          lat: Number(lat.toFixed(2)),
          status: "HONEST", // HONEST | COMPROMISED | OFFLINE
        });
        idx++;
      }
    }
  }

  resetHealthy() {
    for (const n of this.nodes) n.status = "HONEST";
    this.activeScenario = "HEALTHY";
    return this.getSummary();
  }

  /**
   * Simulates realistic macro-scale attacks against a 1,000-node decentralized network:
   *  - REGION_SEIZURE: e.g., an entire continent/jurisdiction is seized or cut off
   *  - OS_ZERO_DAY: e.g., an AI discovers a zero-day affecting 100% of one OS family (200 nodes)
   *  - RANDOM_COMPROMISE: attacker compromises `count` random nodes globally
   *  - COMBINED_BLACK_SWAN: 1 entire region + 1 entire OS family simultaneously!
   */
  applyScenario({ type, target, count = 0 }) {
    for (const n of this.nodes) n.status = "HONEST";

    if (type === "REGION_SEIZURE") {
      for (const n of this.nodes) {
        if (n.regionId === target) n.status = "COMPROMISED";
      }
      this.activeScenario = `REGION_SEIZURE:${target}`;
    } else if (type === "OS_ZERO_DAY") {
      for (const n of this.nodes) {
        if (n.os === target) n.status = "COMPROMISED";
      }
      this.activeScenario = `OS_ZERO_DAY:${target}`;
    } else if (type === "RANDOM_COMPROMISE") {
      const cap = Math.max(0, Math.min(this.totalNodes, Number(count)));
      const rand = seededRand(9991 + cap);
      const indices = this.nodes.map((_, i) => i);
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      for (let i = 0; i < cap; i++) {
        this.nodes[indices[i]].status = "COMPROMISED";
      }
      this.activeScenario = `RANDOM_COMPROMISE:${cap}`;
    } else if (type === "COMBINED_BLACK_SWAN") {
      // North America seized + all Hardened Linux compromised (~376 nodes)
      for (const n of this.nodes) {
        if (n.regionId === "na" || n.os === "Hardened Linux") {
          n.status = "COMPROMISED";
        }
      }
      this.activeScenario = "COMBINED_BLACK_SWAN";
    } else {
      this.activeScenario = "HEALTHY";
    }

    return this.getSummary();
  }

  getSummary() {
    const honest = this.nodes.filter((n) => n.status === "HONEST").length;
    const compromised = this.totalNodes - honest;
    const consensusSafe = honest >= this.bftQuorum;
    const secrecySafe = compromised < this.shamirThreshold;

    const byRegion = REGIONS.map((r) => {
      const rNodes = this.nodes.filter((n) => n.regionId === r.id);
      const rHonest = rNodes.filter((n) => n.status === "HONEST").length;
      return {
        id: r.id,
        name: r.name,
        total: rNodes.length,
        honest: rHonest,
        compromised: rNodes.length - rHonest,
      };
    });

    const byOs = OS_TYPES.map((os) => {
      const oNodes = this.nodes.filter((n) => n.os === os);
      const oHonest = oNodes.filter((n) => n.status === "HONEST").length;
      return {
        os,
        total: oNodes.length,
        honest: oHonest,
        compromised: oNodes.length - oHonest,
      };
    });

    // Clear human explanation of the exact security effect
    let effectExplanation = "";
    if (compromised === 0) {
      effectExplanation =
        "All 1,000 decentralized nodes across 6 continents and 5 OS families are honest. Even under P = NP, an attacker must simultaneously compromise 501 independent nodes just to read 1 bit of a Shamir secret, or 334+ nodes to halt IT-BFT consensus.";
    } else if (consensusSafe && secrecySafe) {
      effectExplanation = `DEFENSE HELD! Even with ${compromised} nodes compromised (${Math.round(
        (compromised / this.totalNodes) * 100
      )}% of the globe), ${honest}/1,000 honest nodes still exceed the ${
        this.bftQuorum
      }-node IT-BFT quorum. Transfers continue normally and 0 bits of any Shamir secret leaked (attacker needs ${
        this.shamirThreshold
      } shares).`;
    } else if (!consensusSafe && secrecySafe) {
      effectExplanation = `FAIL-SAFE FREEZE! ${compromised} nodes are compromised, dropping honest nodes (${honest}) below the ${this.bftQuorum} IT-BFT quorum. The registry safely HALTS transfers to prevent forgery—and because ${compromised} < ${this.shamirThreshold}, your Shamir secrets STILL have 0 bits leaked!`;
    } else {
      effectExplanation = `CRITICAL THRESHOLD BREACHED! ${compromised} nodes compromised (≥ ${this.shamirThreshold} Shamir threshold). This shows why true geographic, legal, and OS diversity matters so no single event can ever hit >50% of custodians.`;
    }

    return {
      totalNodes: this.totalNodes,
      honestNodes: honest,
      compromisedNodes: compromised,
      bftQuorum: this.bftQuorum,
      shamirThreshold: this.shamirThreshold,
      consensusSafe,
      secrecySafe,
      activeScenario: this.activeScenario,
      effectExplanation,
      byRegion,
      byOs,
      nodes: this.nodes,
    };
  }
}
