import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Safety check: refuse to run if NODE_ENV is "production"
if (process.env.NODE_ENV === "production") {
  console.error("ERROR: Refusing to run seed script in production environment (NODE_ENV=production).");
  process.exit(1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables via dotenv
dotenv.config({ path: path.resolve(__dirname, "../.env.local") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/freelance-hub";

// Import existing Mongoose models
import User from "../src/models/User.js";
import Client from "../src/models/Client.js";
import Project from "../src/models/Project.js";
import Task from "../src/models/Task.js";
import Deliverable from "../src/models/Deliverable.js";
import Payment from "../src/models/Payment.js";
import Activity from "../src/models/Activity.js";
import Comment from "../src/models/Comment.js";

async function seed() {
  console.log("--------------------------------------------------");
  console.log("FreelanceHub Database Seed");
  console.log(`Target: ${MONGODB_URI.replace(/:[^:@]+@/, ":****@")}`);
  console.log("--------------------------------------------------");

  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB successfully.");

  // Clear existing collections
  console.log("Clearing all existing collections...");
  await Promise.all([
    User.deleteMany({}),
    Client.deleteMany({}),
    Project.deleteMany({}),
    Task.deleteMany({}),
    Deliverable.deleteMany({}),
    Payment.deleteMany({}),
    Activity.deleteMany({}),
    Comment.deleteMany({}),
  ]);

  // Drop legacy global email_1 unique index on clients if present so per-user uniqueness applies
  try {
    await Client.collection.dropIndex("email_1");
  } catch {
    // Ignore if index does not exist
  }
  await Client.syncIndexes();
  console.log("All existing data cleared.");

  // 0. Seed Demo User (demo@example.com / Demo@1234)
  const demoPasswordHash = await bcrypt.hash("Demo@1234", 12);
  const demoUser = await User.create({
    name: "Demo Freelancer",
    email: "demo@example.com",
    passwordHash: demoPasswordHash,
  });
  console.log(`Created demo user: ${demoUser.email}`);

  const now = new Date();
  const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const daysFromNow = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  // 1. Seed 4 Clients (Different Companies)
  const clientsData = [
    {
      name: "Rohan Sharma",
      email: "rohan@nexatech.io",
      phone: "+91 98765 43210",
      companyName: "NexaTech Labs",
      contactDetails: {
        address: "Koramangala, Bangalore, Karnataka",
        website: "https://nexatech.io",
      },
      notes: "Fast-growing AI SaaS startup. Prompt payer via NEFT/RTGS.",
    },
    {
      name: "Ananya Deshmukh",
      email: "ananya@greenwave.eco",
      phone: "+91 91234 56789",
      companyName: "GreenWave Mobility",
      contactDetails: {
        address: "Kalyani Nagar, Pune, Maharashtra",
        website: "https://greenwave.eco",
      },
      notes: "Electric fleet telematics platform. Thorough code reviews.",
    },
    {
      name: "Priya Nambiar",
      email: "priya@aurahealth.in",
      phone: "+91 99887 76655",
      companyName: "Aura Wellness",
      contactDetails: {
        address: "Bandra West, Mumbai, Maharashtra",
        website: "https://aurahealth.in",
      },
      notes: "D2C Ayurvedic health products. Shopify + Razorpay custom integrations.",
    },
    {
      name: "Vikramaditya Verma",
      email: "vikram@artisanoak.com",
      phone: "+91 98220 11223",
      companyName: "Artisan Oak Studio",
      contactDetails: {
        address: "Mehrauli, New Delhi",
        website: "https://artisanoak.com",
      },
      notes: "Luxury bespoke architecture & designer furniture atelier.",
    },
  ];

  const createdClients = await Client.create(
    clientsData.map((c) => ({ ...c, user: demoUser._id }))
  );
  console.log(`Created ${createdClients.length} clients.`);

  // 2. Seed 8 Projects (Mix of all 5 statuses and 4 priorities; past, near, and far deadlines)
  const projectsData = [
    // P0: NexaTech - In Progress, High, Due in 5 days (Near)
    {
      client: createdClients[0]._id,
      title: "SaaS Analytics Dashboard UI",
      description: "Modern analytics dashboard built with Next.js, Tailwind CSS, and Recharts with multi-tenant workspaces.",
      budget: 150000,
      agreedAmount: 150000,
      startDate: daysAgo(25),
      deadline: daysFromNow(5),
      status: "In Progress",
      priority: "High",
      progress: 0,
    },
    // P1: NexaTech - Completed, Urgent, Past deadline
    {
      client: createdClients[0]._id,
      title: "API Gateway & Microservices",
      description: "Fastify reverse proxy with rate limiting, Redis token caching, and OAuth2 JWT authentication.",
      budget: 200000,
      agreedAmount: 200000,
      startDate: daysAgo(60),
      deadline: daysAgo(10),
      status: "Completed",
      priority: "Urgent",
      progress: 0,
    },
    // P2: GreenWave - In Progress, Urgent, Due in 3 days (Near)
    {
      client: createdClients[1]._id,
      title: "EV Fleet Telematics Mobile App",
      description: "Cross-platform mobile application for real-time driver telemetry, battery alerts, and charging reservations.",
      budget: 280000,
      agreedAmount: 280000,
      startDate: daysAgo(30),
      deadline: daysFromNow(3),
      status: "In Progress",
      priority: "Urgent",
      progress: 0,
    },
    // P3: GreenWave - Planning, Medium, Far away deadline
    {
      client: createdClients[1]._id,
      title: "Battery Health Monitoring Cloud API",
      description: "Time-series predictive analytics system for battery degradation curves and fleet anomaly detection.",
      budget: 90000,
      agreedAmount: 90000,
      startDate: daysFromNow(2),
      deadline: daysFromNow(45),
      status: "Planning",
      priority: "Medium",
      progress: 0,
    },
    // P4: Aura Wellness - In Progress, High, Due in 6 days (Near)
    {
      client: createdClients[2]._id,
      title: "E-Commerce Shopify Redesign",
      description: "Custom headless storefront redesign, personalized dosha quiz engine, and subscription checkout flow.",
      budget: 120000,
      agreedAmount: 120000,
      startDate: daysAgo(40),
      deadline: daysFromNow(6),
      status: "In Progress",
      priority: "High",
      progress: 0,
    },
    // P5: Aura Wellness - On Hold, Low, Far away deadline
    {
      client: createdClients[2]._id,
      title: "Consultation Booking Portal",
      description: "Doctor scheduling and video tele-consultation platform with automated WhatsApp appointment reminders.",
      budget: 75000,
      agreedAmount: 75000,
      startDate: daysAgo(20),
      deadline: daysFromNow(60),
      status: "On Hold",
      priority: "Low",
      progress: 0,
    },
    // P6: Artisan Oak - Completed, High, Past deadline
    {
      client: createdClients[3]._id,
      title: "Luxury Furniture 3D Showroom",
      description: "Interactive Three.js web showroom featuring physical materials, real-time lighting, and custom fabric swaps.",
      budget: 220000,
      agreedAmount: 220000,
      startDate: daysAgo(90),
      deadline: daysAgo(15),
      status: "Completed",
      priority: "High",
      progress: 0,
    },
    // P7: Artisan Oak - Cancelled, Low, Past deadline
    {
      client: createdClients[3]._id,
      title: "Interior AR Measurement Tool",
      description: "WebXR augmented reality spatial placement experiment for visualizing dining tables inside floorplans.",
      budget: 60000,
      agreedAmount: 60000,
      startDate: daysAgo(45),
      deadline: daysAgo(5),
      status: "Cancelled",
      priority: "Low",
      progress: 0,
    },
  ];

  const createdProjects = await Project.create(
    projectsData.map((p) => ({ ...p, user: demoUser._id }))
  );
  console.log(`Created ${createdProjects.length} projects across all statuses and priorities.`);

  // 3. Seed 28 Tasks & Milestones (Mix of Tasks & Milestones, some overdue, some completed)
  const tasksData = [
    // Project 0: SaaS Analytics Dashboard UI (In Progress)
    {
      project: createdProjects[0]._id,
      title: "Design system token setup & Tailwind config",
      description: "Define CSS custom properties for dark mode and responsive typography.",
      type: "Task",
      priority: "High",
      deadline: daysAgo(14),
      status: "Completed",
      completedAt: daysAgo(12),
    },
    {
      project: createdProjects[0]._id,
      title: "Recharts revenue and volume charts integration",
      description: "Hook up aggregated monthly collection API with tooltip formatting.",
      type: "Task",
      priority: "Urgent",
      deadline: daysAgo(2), // Overdue!
      status: "In Progress",
    },
    {
      project: createdProjects[0]._id,
      title: "Interactive status donut chart widget",
      description: "Render delivery distribution with pie slices and category legends.",
      type: "Task",
      priority: "Medium",
      deadline: daysFromNow(2),
      status: "In Progress",
    },
    {
      project: createdProjects[0]._id,
      title: "Milestone: UI Component Library Approval",
      description: "Complete design review with NexaTech engineering leadership.",
      type: "Milestone",
      priority: "High",
      deadline: daysFromNow(5),
      status: "To Do",
    },

    // Project 1: API Gateway (Completed)
    {
      project: createdProjects[1]._id,
      title: "Reverse proxy router and route matching",
      description: "Fastify setup with route-level rate limiting.",
      type: "Task",
      priority: "High",
      deadline: daysAgo(45),
      status: "Completed",
      completedAt: daysAgo(40),
    },
    {
      project: createdProjects[1]._id,
      title: "Redis token blacklisting and session revoking",
      description: "Cluster configuration with automatic key eviction.",
      type: "Task",
      priority: "Urgent",
      deadline: daysAgo(30),
      status: "Completed",
      completedAt: daysAgo(28),
    },
    {
      project: createdProjects[1]._id,
      title: "Milestone: Gateway Production Deployment",
      description: "Live cluster verification and load test benchmark.",
      type: "Milestone",
      priority: "Urgent",
      deadline: daysAgo(10),
      status: "Completed",
      completedAt: daysAgo(10),
    },

    // Project 2: EV Fleet Telematics Mobile App (In Progress)
    {
      project: createdProjects[2]._id,
      title: "BLE telemetry communication protocol",
      description: "Bluetooth Low Energy background listener for onboard diagnostics.",
      type: "Task",
      priority: "Urgent",
      deadline: daysAgo(5), // Overdue!
      status: "In Progress",
    },
    {
      project: createdProjects[2]._id,
      title: "Mapbox live fleet tracking map view",
      description: "Cluster markers, route history replay, and charge station geofencing.",
      type: "Task",
      priority: "High",
      deadline: daysFromNow(2),
      status: "In Progress",
    },
    {
      project: createdProjects[2]._id,
      title: "Push notifications for low SoC battery alert",
      description: "Firebase Cloud Messaging integration for critical alerts.",
      type: "Task",
      priority: "Medium",
      deadline: daysFromNow(3),
      status: "To Do",
    },
    {
      project: createdProjects[2]._id,
      title: "Milestone: Beta Flight Test Release",
      description: "Distribute TestFlight and Play Store internal track build.",
      type: "Milestone",
      priority: "Urgent",
      deadline: daysFromNow(3),
      status: "To Do",
    },

    // Project 3: Battery Health Monitoring Cloud API (Planning)
    {
      project: createdProjects[3]._id,
      title: "Time-series database schema design",
      description: "TimescaleDB hypertable definition for high-frequency telemetry.",
      type: "Task",
      priority: "Medium",
      deadline: daysFromNow(15),
      status: "To Do",
    },
    {
      project: createdProjects[3]._id,
      title: "Machine learning degradation model interface",
      description: "REST API contract for Python inference service.",
      type: "Task",
      priority: "Low",
      deadline: daysFromNow(25),
      status: "To Do",
    },
    {
      project: createdProjects[3]._id,
      title: "Milestone: Architecture Specification Signoff",
      description: "Formal technical architecture document review.",
      type: "Milestone",
      priority: "Medium",
      deadline: daysFromNow(10),
      status: "To Do",
    },

    // Project 4: E-Commerce Shopify Redesign (In Progress)
    {
      project: createdProjects[4]._id,
      title: "Shopify Storefront API GraphQL query curation",
      description: "Optimized product, collection, and variant queries.",
      type: "Task",
      priority: "High",
      deadline: daysAgo(20),
      status: "Completed",
      completedAt: daysAgo(18),
    },
    {
      project: createdProjects[4]._id,
      title: "Interactive Dosha assessment diagnostic quiz",
      description: "12-question dynamic assessment recommending specific herbal products.",
      type: "Task",
      priority: "Urgent",
      deadline: daysAgo(1), // Overdue!
      status: "In Progress",
    },
    {
      project: createdProjects[4]._id,
      title: "Cart slideout and Razorpay checkout hooks",
      description: "Custom drawer with free gift progress bar and instant checkout.",
      type: "Task",
      priority: "High",
      deadline: daysFromNow(4),
      status: "In Progress",
    },
    {
      project: createdProjects[4]._id,
      title: "Milestone: Staging Storefront QA",
      description: "End-to-end purchasing test on Shopify sandbox.",
      type: "Milestone",
      priority: "High",
      deadline: daysFromNow(6),
      status: "To Do",
    },

    // Project 5: Consultation Booking Portal (On Hold)
    {
      project: createdProjects[5]._id,
      title: "Doctor calendar slot synchronization",
      description: "Google Calendar two-way sync for ayurvedic physicians.",
      type: "Task",
      priority: "Medium",
      deadline: daysAgo(8), // Overdue!
      status: "To Do",
    },
    {
      project: createdProjects[5]._id,
      title: "WhatsApp webhook template messaging",
      description: "Twilio API integration for booking confirmations.",
      type: "Task",
      priority: "Low",
      deadline: daysFromNow(30),
      status: "To Do",
    },
    {
      project: createdProjects[5]._id,
      title: "Milestone: HIPAA & Indian Telehealth Compliance Review",
      description: "Ensure patient data isolation and medical recording consent.",
      type: "Milestone",
      priority: "Medium",
      deadline: daysFromNow(40),
      status: "To Do",
    },

    // Project 6: Luxury Furniture 3D Showroom (Completed)
    {
      project: createdProjects[6]._id,
      title: "GLTF/GLB 3D model geometry optimization",
      description: "Draco compression and LOD hierarchy setup for WebGL performance.",
      type: "Task",
      priority: "High",
      deadline: daysAgo(70),
      status: "Completed",
      completedAt: daysAgo(68),
    },
    {
      project: createdProjects[6]._id,
      title: "Three.js PBR lighting & shadow shaders",
      description: "Realistic environment map reflection and ambient occlusion.",
      type: "Task",
      priority: "Urgent",
      deadline: daysAgo(40),
      status: "Completed",
      completedAt: daysAgo(38),
    },
    {
      project: createdProjects[6]._id,
      title: "Fabric and wood stain customization controls",
      description: "Real-time material swap with dynamic pricing calculation.",
      type: "Task",
      priority: "High",
      deadline: daysAgo(25),
      status: "Completed",
      completedAt: daysAgo(22),
    },
    {
      project: createdProjects[6]._id,
      title: "Milestone: Showroom Launch on Production Domain",
      description: "Live deployment on Vercel with CDN edge caching.",
      type: "Milestone",
      priority: "High",
      deadline: daysAgo(15),
      status: "Completed",
      completedAt: daysAgo(15),
    },

    // Project 7: Interior AR Measurement Tool (Cancelled)
    {
      project: createdProjects[7]._id,
      title: "WebXR hit-test raycasting implementation",
      description: "Plane detection and surface anchor placing.",
      type: "Task",
      priority: "Medium",
      deadline: daysAgo(35),
      status: "Completed",
      completedAt: daysAgo(32),
    },
    {
      project: createdProjects[7]._id,
      title: "LiDAR depth sensor calibration test",
      description: "iOS WebKit experimental feature validation.",
      type: "Task",
      priority: "Low",
      deadline: daysAgo(10),
      status: "To Do",
    },
    {
      project: createdProjects[7]._id,
      title: "Milestone: Feasibility Prototype Review",
      description: "Prototype cancelled due to iOS browser limitations.",
      type: "Milestone",
      priority: "Low",
      deadline: daysAgo(5),
      status: "To Do",
    },
  ];

  const createdTasks = await Task.create(
    tasksData.map((t) => ({ ...t, user: demoUser._id }))
  );
  console.log(`Created ${createdTasks.length} tasks and milestones.`);

  // 4. Seed 12 Deliverables (All 4 statuses: Pending, Submitted, Approved, Revision Required with links and history)
  const deliverablesData = [
    // D0: P0 - Approved
    {
      project: createdProjects[0]._id,
      title: "Figma UI/UX Component Specifications",
      description: "Comprehensive design system with typography, color palettes, spacing tokens, and component states.",
      submissionDate: daysAgo(12),
      status: "Approved",
      links: [
        { label: "Figma Design System", url: "https://figma.com/file/nexatech-dashboard-spec" },
        { label: "Design Token Export", url: "https://github.com/nexatech/design-tokens" },
      ],
      history: [
        { status: "Pending", note: "Created deliverable ticket", changedAt: daysAgo(22) },
        { status: "Submitted", note: "Uploaded complete Figma design spec", changedAt: daysAgo(14) },
        { status: "Approved", note: "Approved by Rohan Sharma with zero revisions", changedAt: daysAgo(12) },
      ],
    },
    // D1: P0 - Submitted
    {
      project: createdProjects[0]._id,
      title: "Component Storybook Preview",
      description: "Interactive Storybook documentation for custom Recharts wrappers and analytics cards.",
      submissionDate: daysAgo(3),
      status: "Submitted",
      links: [
        { label: "Chromatic Preview", url: "https://chromatic.com/build?appId=nexatech-preview" },
        { label: "GitHub PR #42", url: "https://github.com/nexatech/analytics-ui/pull/42" },
      ],
      history: [
        { status: "Pending", note: "Component development in progress", changedAt: daysAgo(10) },
        { status: "Submitted", note: "Deployed to Chromatic for visual regression review", changedAt: daysAgo(3) },
      ],
    },
    // D2: P1 - Approved
    {
      project: createdProjects[1]._id,
      title: "OpenAPI Specification & Postman Collection",
      description: "OAS 3.1 contract covering all gateway routes, authentication headers, and error responses.",
      submissionDate: daysAgo(35),
      status: "Approved",
      links: [
        { label: "Swagger Hub Spec", url: "https://app.swaggerhub.com/apis/nexatech/gateway/v1" },
        { label: "Postman Collection", url: "https://postman.com/collections/nexatech-gateway" },
      ],
      history: [
        { status: "Pending", note: "Drafting API documentation", changedAt: daysAgo(50) },
        { status: "Submitted", note: "Published OpenAPI definitions", changedAt: daysAgo(38) },
        { status: "Approved", note: "Sign-off from backend engineering lead", changedAt: daysAgo(35) },
      ],
    },
    // D3: P1 - Approved
    {
      project: createdProjects[1]._id,
      title: "Load Test Benchmark Report",
      description: "k6 performance testing report showing 25,000 req/sec at p99 < 8ms latency.",
      submissionDate: daysAgo(15),
      status: "Approved",
      links: [
        { label: "k6 Cloud Results", url: "https://app.k6.io/runs/nexatech-loadtest-results" },
      ],
      history: [
        { status: "Pending", note: "Benchmark suite authoring", changedAt: daysAgo(25) },
        { status: "Submitted", note: "Load test complete across 3 clusters", changedAt: daysAgo(16) },
        { status: "Approved", note: "All SLAs met; deployment authorized", changedAt: daysAgo(15) },
      ],
    },
    // D4: P2 - Revision Required
    {
      project: createdProjects[2]._id,
      title: "BLE Telemetry Connection Driver",
      description: "Native bridge driver for vehicle CAN bus telematics data over Bluetooth Low Energy.",
      submissionDate: daysAgo(6),
      status: "Revision Required",
      links: [
        { label: "GitHub Branch", url: "https://github.com/greenwave/fleet-app/tree/feature/ble-driver" },
      ],
      history: [
        { status: "Pending", note: "Created driver development branch", changedAt: daysAgo(20) },
        { status: "Submitted", note: "Submitted initial PR for vehicle testing", changedAt: daysAgo(6) },
        { status: "Revision Required", note: "Packet drop observed during vehicle ignition cycle. Needs reconnect retry loop.", changedAt: daysAgo(4) },
      ],
    },
    // D5: P2 - Submitted
    {
      project: createdProjects[2]._id,
      title: "Mobile App Wireframes & Interactive Prototype",
      description: "Figma prototype for driver route dispatch, live SoC gauges, and charge point reservations.",
      submissionDate: daysAgo(2),
      status: "Submitted",
      links: [
        { label: "Figma Driver Prototype", url: "https://figma.com/proto/greenwave-fleet-mobile" },
      ],
      history: [
        { status: "Pending", note: "Wireframing UX screens", changedAt: daysAgo(15) },
        { status: "Submitted", note: "Submitted for fleet manager walkthrough", changedAt: daysAgo(2) },
      ],
    },
    // D6: P3 - Pending
    {
      project: createdProjects[3]._id,
      title: "Cloud Infrastructure Terraform Plan",
      description: "Infrastructure as Code definitions for TimescaleDB multi-region cluster on AWS.",
      submissionDate: null,
      status: "Pending",
      links: [
        { label: "Terraform Module", url: "https://github.com/greenwave/battery-infra-tf" },
      ],
      history: [
        { status: "Pending", note: "Drafting cloud architecture module", changedAt: daysAgo(1) },
      ],
    },
    // D7: P4 - Approved
    {
      project: createdProjects[4]._id,
      title: "Shopify Custom Theme Architecture",
      description: "Liquid theme code and Tailwind CSS asset pipelines integrated with Shopify CLI.",
      submissionDate: daysAgo(22),
      status: "Approved",
      links: [
        { label: "Shopify Preview Link", url: "https://aurahealth.myshopify.com/?preview_theme_id=12345" },
        { label: "Theme Repository", url: "https://github.com/aurawellness/shopify-theme" },
      ],
      history: [
        { status: "Pending", note: "Theme development initiated", changedAt: daysAgo(35) },
        { status: "Submitted", note: "Staging theme deployed", changedAt: daysAgo(24) },
        { status: "Approved", note: "Approved by Priya Nambiar", changedAt: daysAgo(22) },
      ],
    },
    // D8: P4 - Revision Required
    {
      project: createdProjects[4]._id,
      title: "Dosha Diagnostic Quiz Component",
      description: "React client component calculating Ayurvedic constitution with product recommendations.",
      submissionDate: daysAgo(5),
      status: "Revision Required",
      links: [
        { label: "Quiz Sandbox", url: "https://quiz.aurahealth.in/sandbox" },
      ],
      history: [
        { status: "Pending", note: "Created quiz logic ticket", changedAt: daysAgo(18) },
        { status: "Submitted", note: "Submitted quiz scoring algorithm", changedAt: daysAgo(5) },
        { status: "Revision Required", note: "Ayurvedic advisor requested refined weighting for Kapha imbalance questions.", changedAt: daysAgo(3) },
      ],
    },
    // D9: P5 - Pending
    {
      project: createdProjects[5]._id,
      title: "Telehealth Video Consultation Specs",
      description: "WebRTC peer-to-peer signaling architecture and recording storage protocol.",
      submissionDate: null,
      status: "Pending",
      links: [
        { label: "Google Drive Technical Doc", url: "https://drive.google.com/file/d/aura-telehealth-spec" },
      ],
      history: [
        { status: "Pending", note: "Awaiting legal regulatory review before finalizing specs", changedAt: daysAgo(12) },
      ],
    },
    // D10: P6 - Approved
    {
      project: createdProjects[6]._id,
      title: "WebGL 3D Showroom Assets & Source Code",
      description: "Full Three.js WebGL application bundle with optimized furniture meshes and 4K textures.",
      submissionDate: daysAgo(20),
      status: "Approved",
      links: [
        { label: "Live 3D Showroom", url: "https://3d.artisanoak.com" },
        { label: "GitHub Production Release", url: "https://github.com/artisanoak/3d-showroom/releases/tag/v1.0" },
      ],
      history: [
        { status: "Pending", note: "3D model baking and scene setup", changedAt: daysAgo(60) },
        { status: "Submitted", note: "Shipped staging URL for client review", changedAt: daysAgo(22) },
        { status: "Approved", note: "Showroom approved by Vikramaditya Verma", changedAt: daysAgo(20) },
      ],
    },
    // D11: P7 - Revision Required
    {
      project: createdProjects[7]._id,
      title: "WebXR AR Camera Calibration Test",
      description: "Augmented reality surface placement prototype running on iOS QuickLook and Android SceneViewer.",
      submissionDate: daysAgo(25),
      status: "Revision Required",
      links: [
        { label: "AR Test Link", url: "https://ar.artisanoak.com/test" },
      ],
      history: [
        { status: "Pending", note: "WebXR prototype setup", changedAt: daysAgo(40) },
        { status: "Submitted", note: "Initial AR test link delivered", changedAt: daysAgo(25) },
        { status: "Revision Required", note: "Drifting scale issues on non-LiDAR iPhones. Project later halted.", changedAt: daysAgo(20) },
      ],
    },
  ];

  const createdDeliverables = await Deliverable.create(
    deliverablesData.map((d) => ({ ...d, user: demoUser._id }))
  );
  console.log(`Created ${createdDeliverables.length} deliverables covering all 4 statuses with links and history.`);

  // 5. Seed 18 Payments (Spread across last 6 months, never exceeding agreedAmount)
  const paymentsData = [
    // Project 0: SaaS Analytics Dashboard UI (Agreed: 150000 | Total Paid: 120000)
    {
      project: createdProjects[0]._id,
      client: createdClients[0]._id,
      amount: 50000,
      type: "Advance",
      date: daysAgo(24),
      method: "Bank Transfer (NEFT)",
      note: "Initial contract signing deposit (33%)",
    },
    {
      project: createdProjects[0]._id,
      client: createdClients[0]._id,
      amount: 40000,
      type: "Milestone",
      date: daysAgo(10),
      method: "Bank Transfer (RTGS)",
      note: "Milestone 1: Design system token approval",
    },
    {
      project: createdProjects[0]._id,
      client: createdClients[0]._id,
      amount: 30000,
      type: "Milestone",
      date: daysAgo(3),
      method: "Bank Transfer (NEFT)",
      note: "Milestone 2: Recharts analytics implementation",
    },

    // Project 1: API Gateway (Agreed: 200000 | Total Paid: 200000 - Fully Paid)
    {
      project: createdProjects[1]._id,
      client: createdClients[0]._id,
      amount: 80000,
      type: "Advance",
      date: daysAgo(58),
      method: "Bank Transfer (RTGS)",
      note: "Project kickoff advance",
    },
    {
      project: createdProjects[1]._id,
      client: createdClients[0]._id,
      amount: 70000,
      type: "Milestone",
      date: daysAgo(35),
      method: "Bank Transfer (RTGS)",
      note: "Milestone 1: Gateway reverse proxy and route caching",
    },
    {
      project: createdProjects[1]._id,
      client: createdClients[0]._id,
      amount: 50000,
      type: "Final",
      date: daysAgo(10),
      method: "Bank Transfer (RTGS)",
      note: "Final project settlement post load testing",
    },

    // Project 2: EV Fleet Telematics (Agreed: 280000 | Total Paid: 250000)
    {
      project: createdProjects[2]._id,
      client: createdClients[1]._id,
      amount: 100000,
      type: "Advance",
      date: daysAgo(28),
      method: "Bank Transfer (NEFT)",
      note: "Telemetry app kickoff advance",
    },
    {
      project: createdProjects[2]._id,
      client: createdClients[1]._id,
      amount: 60000,
      type: "Milestone",
      date: daysAgo(18),
      method: "Bank Transfer (NEFT)",
      note: "Milestone 1: Mapbox live tracking integration",
    },
    {
      project: createdProjects[2]._id,
      client: createdClients[1]._id,
      amount: 60000,
      type: "Milestone",
      date: daysAgo(8),
      method: "Bank Transfer (NEFT)",
      note: "Milestone 2: Driver authentication & charging slot hooks",
    },
    {
      project: createdProjects[2]._id,
      client: createdClients[1]._id,
      amount: 30000,
      type: "Milestone",
      date: daysAgo(2),
      method: "UPI Transfer",
      note: "Milestone 3: Low battery push notification triggers",
    },

    // Project 3: Battery Health Monitoring (Agreed: 90000 | Total Paid: 30000)
    {
      project: createdProjects[3]._id,
      client: createdClients[1]._id,
      amount: 30000,
      type: "Advance",
      date: daysAgo(1),
      method: "Bank Transfer (NEFT)",
      note: "Planning and architecture sprint retainer",
    },

    // Project 4: E-Commerce Shopify Redesign (Agreed: 120000 | Total Paid: 80000)
    {
      project: createdProjects[4]._id,
      client: createdClients[2]._id,
      amount: 40000,
      type: "Advance",
      date: daysAgo(38),
      method: "Razorpay Transfer",
      note: "Storefront redesign kickoff advance",
    },
    {
      project: createdProjects[4]._id,
      client: createdClients[2]._id,
      amount: 40000,
      type: "Milestone",
      date: daysAgo(20),
      method: "Razorpay Transfer",
      note: "Milestone 1: Shopify Liquid theme approval",
    },

    // Project 5: Consultation Booking Portal (Agreed: 75000 | Total Paid: 25000)
    {
      project: createdProjects[5]._id,
      client: createdClients[2]._id,
      amount: 25000,
      type: "Advance",
      date: daysAgo(19),
      method: "Razorpay Transfer",
      note: "Initial discovery sprint deposit",
    },

    // Project 6: Luxury Furniture 3D Showroom (Agreed: 220000 | Total Paid: 220000 - Fully Paid)
    {
      project: createdProjects[6]._id,
      client: createdClients[3]._id,
      amount: 80000,
      type: "Advance",
      date: daysAgo(85),
      method: "Bank Transfer (RTGS)",
      note: "3D showroom kickoff advance (6 months ago trend)",
    },
    {
      project: createdProjects[6]._id,
      client: createdClients[3]._id,
      amount: 70000,
      type: "Milestone",
      date: daysAgo(45),
      method: "Bank Transfer (RTGS)",
      note: "Milestone 1: Three.js PBR shader completion",
    },
    {
      project: createdProjects[6]._id,
      client: createdClients[3]._id,
      amount: 70000,
      type: "Final",
      date: daysAgo(14),
      method: "Bank Transfer (RTGS)",
      note: "Final settlement upon live domain production handover",
    },

    // Project 7: Interior AR Tool (Agreed: 60000 | Total Paid: 20000)
    {
      project: createdProjects[7]._id,
      client: createdClients[3]._id,
      amount: 20000,
      type: "Advance",
      date: daysAgo(42),
      method: "Bank Transfer (NEFT)",
      note: "AR research & WebXR feasibility study advance",
    },
  ];

  const createdPayments = await Payment.create(
    paymentsData.map((p) => ({ ...p, user: demoUser._id }))
  );
  console.log(`Created ${createdPayments.length} payments spread across the last 6 months.`);

  // 6. Recalculate each project's progress based on completed tasks
  console.log("Recalculating project progress for all projects...");
  for (const proj of createdProjects) {
    const total = await Task.countDocuments({ project: proj._id });
    const completed = await Task.countDocuments({ project: proj._id, status: "Completed" });
    const progress = total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;

    await Project.findByIdAndUpdate(proj._id, { progress });
    console.log(` - Project "${proj.title}": ${completed}/${total} tasks completed (${progress}%)`);
  }

  // 7. Seed Activities and Comments for rich overview feeds
  const activitiesData = [
    {
      project: createdProjects[0]._id,
      type: "project",
      message: 'Project "SaaS Analytics Dashboard UI" created',
      createdAt: daysAgo(25),
    },
    {
      project: createdProjects[0]._id,
      type: "payment",
      message: "Payment of ₹50,000 recorded (Advance)",
      createdAt: daysAgo(24),
    },
    {
      project: createdProjects[0]._id,
      type: "task",
      message: 'Task "Design system token setup & Tailwind config" moved to Completed',
      createdAt: daysAgo(12),
    },
    {
      project: createdProjects[0]._id,
      type: "deliverable",
      message: 'Deliverable "Figma UI/UX Component Specifications" status changed to Approved',
      createdAt: daysAgo(12),
    },
    {
      project: createdProjects[0]._id,
      type: "payment",
      message: "Payment of ₹40,000 recorded (Milestone)",
      createdAt: daysAgo(10),
    },
    {
      project: createdProjects[0]._id,
      type: "deliverable",
      message: 'Deliverable "Component Storybook Preview" created (Submitted)',
      createdAt: daysAgo(3),
    },
    {
      project: createdProjects[0]._id,
      type: "payment",
      message: "Payment of ₹30,000 recorded (Milestone)",
      createdAt: daysAgo(3),
    },
  ];

  await Activity.create(activitiesData.map((a) => ({ ...a, user: demoUser._id })));

  const commentsData = [
    {
      project: createdProjects[0]._id,
      content: "Rohan confirmed they need the Recharts tooltips styled with neutral dark borders to match their primary app aesthetic.",
      author: "Freelancer",
      createdAt: daysAgo(11),
    },
    {
      project: createdProjects[0]._id,
      content: "Storybook build deployed to Chromatic; awaiting final visual QA from NexaTech frontend team.",
      author: "Freelancer",
      createdAt: daysAgo(2),
    },
  ];

  await Comment.create(commentsData.map((c) => ({ ...c, user: demoUser._id })));

  console.log("\n==================================================");
  console.log("             SEED SUMMARY REPORT                 ");
  console.log("==================================================");
  console.log(`✓ Demo User:     ${demoUser.email} / Demo@1234`);
  console.log(`✓ Clients:       ${createdClients.length} (4 distinct companies)`);
  console.log(`✓ Projects:      ${createdProjects.length} (all 5 statuses & 4 priorities)`);
  console.log(`✓ Tasks:         ${createdTasks.length} (tasks & milestones, includes overdue)`);
  console.log(`✓ Deliverables:  ${createdDeliverables.length} (all 4 statuses with history & links)`);
  console.log(`✓ Payments:      ${createdPayments.length} (spread over 6 months, all <= agreedAmount)`);
  console.log(`✓ Activities:    ${activitiesData.length}`);
  console.log(`✓ Comments:      ${commentsData.length}`);
  console.log("==================================================");
  console.log("Database seeded successfully with realistic demo data!");

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seeding failed with error:", err);
  mongoose.disconnect();
  process.exit(1);
});
