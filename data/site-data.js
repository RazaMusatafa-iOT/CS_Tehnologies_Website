/* ==========================================================================
   CS Technologies — site data (single source of truth)
   Used by every page AND by the chatbot's RAG ingest script.
   Kept as a plain script (window.CS_DATA = {...}) so pages also work when
   opened straight from disk. The object itself is valid JSON: keep it that
   way (double quotes, no trailing commas, no comments inside the braces).

   Government-sponsored programmes: add objects with "type": "government".
   They will appear automatically in cards, filters, tabs and the chatbot.
   Never add a programme, fee or link that has not been confirmed.
   ========================================================================== */
window.CS_DATA = {
  "institute": {
    "name": "CS Technologies",
    "tagline": "IT Training Institute",
    "slogan": "Your gateway to a successful career in the tech industry",
    "city": "Islamabad",
    "since": 2018,
    "address": "First Floor, Eastern Side, Al Makkah Center, 70 West, Jinnah Avenue, Blue Area, Islamabad",
    "addressShort": "Al Makkah Center, Blue Area, Islamabad",
    "phone": "051 2348287",
    "phoneIntl": "+92512348287",
    "phone2": "0316 9994589",
    "phone2Intl": "+923169994589",
    "whatsappDisplay": "0301 5468049",
    "whatsapp": "https://wa.me/923015468049",
    "registrationFee": 2000,
    "currency": "PKR",
    "feePolicy": "Course fees cover training only. The official exam voucher is bought separately; we guide you through buying and booking it. A one-time registration fee of PKR 2,000 applies to paid courses.",
    "stats": {
      "tracks": "10+",
      "students": "2,500+",
      "passRate": "85%",
      "labAccess": "24/7"
    },
    "features": [
      "Real equipment labs: physical Cisco routers, switches and firewalls plus cloud sandboxes",
      "Certified trainers who are working professionals and hold the certification they teach",
      "Exam-focused teaching mapped to the latest official blueprints, with mock exams and voucher guidance",
      "Weekday evening, weekend and online batches",
      "Career support after the course: CV reviews, interview preparation and referrals to hiring partners",
      "Every class is recorded and on the learning portal within 24 hours"
    ],
    "admissionSteps": [
      "Choose a course and batch",
      "Apply online or on WhatsApp",
      "Pay the PKR 2,000 registration fee to reserve your seat",
      "Attend orientation and start classes"
    ],
    "freeSeminar": "A free career guidance seminar is held every month.",
    "vision": "To provide top-quality technical training that helps individuals and businesses reach their full potential in technology, through quality education and hands-on experience.",
    "mission": "To close the gap between ambition and achievement by building students' knowledge, skills and confidence in technology, while encouraging innovation, critical thinking and professional growth."
  },
  "courses": [
    {
      "id": "ccna",
      "title": "CCNA (200-301)",
      "type": "paid",
      "track": "Networking",
      "level": "Beginner",
      "short": "The most recognised entry-level networking certification. Install, configure and troubleshoot real networks.",
      "description": "Cisco Certified Network Associate is the starting point for a networking career. You learn how networks are built and kept running, practising every topic on physical Cisco routers and switches in our lab. CS Technologies arranges on-site, real-time lab training for all learners.",
      "highlights": [
        "Network fundamentals, IPv4/IPv6 addressing and subnetting",
        "Switching, VLANs and inter-VLAN routing",
        "Static routing and OSPF",
        "IP services, network security basics and wireless",
        "Automation and programmability basics"
      ],
      "eligibility": "Basic computer skills. No IT degree or prior networking experience needed.",
      "duration": "10 weeks",
      "weeks": 10,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 35000,
        "currency": "PKR",
        "note": "Exam voucher not included"
      },
      "exam": "Cisco CCNA 200-301",
      "provider": "CS Technologies",
      "trainer": "Abdul Waheed Khan",
      "status": "open",
      "popular": 1,
      "registration": {
        "url": "admissions.html?course=ccna",
        "details": "Apply online or on WhatsApp and pay the PKR 2,000 registration fee to reserve a seat."
      },
      "verified": true,
      "outline": [
        {
          "module": "Network Fundamentals",
          "topics": "Roles of network components; OSI and TCP/IP models; IPv4 addressing and subnetting; IPv6 addressing and address types"
        },
        {
          "module": "Router Basics and LAN Switching",
          "topics": "Router modes, security and IP configuration; point-to-point links; CDP and LLDP; collision and broadcast domains; Spanning Tree (PVST, RSTP); VLANs and trunking; EtherChannel; Cisco wireless architecture, AP modes and WLC setup"
        },
        {
          "module": "IP Routing",
          "topics": "Static, floating static and default routes for IPv4 and IPv6; single-area OSPF; DR/BDR election; point-to-point OSPF; router IDs"
        },
        {
          "module": "IP Services",
          "topics": "NAT, NTP, DNS, SNMP, Syslog, QoS, FTP/TFTP, DHCP, Telnet and SSH; first-hop redundancy (HSRP, VRRP, GLBP)"
        },
        {
          "module": "Security Fundamentals",
          "topics": "Access control lists; site-to-site and remote-access VPNs; AAA; port security; DHCP snooping; dynamic ARP inspection"
        },
        {
          "module": "Automation and Programmability",
          "topics": "How automation changes network management; traditional vs controller-based networking; campus device management vs Cisco DNA Center"
        }
      ],
      "outlineSource": "Official CS Technologies course outline"
    },
    {
      "id": "ccnp",
      "title": "CCNP Enterprise (ENCOR + ENARSI)",
      "type": "paid",
      "track": "Networking",
      "level": "Advanced",
      "short": "Professional-level enterprise networking: advanced routing, SD-WAN, wireless, virtualisation and automation.",
      "description": "Take your networking skills to the professional level. This course covers both CCNP Enterprise exams: the ENCOR core exam and the ENARSI advanced routing concentration.",
      "highlights": [
        "Enterprise architecture, virtualisation and SD-WAN",
        "Advanced OSPF, EIGRP and BGP",
        "Route redistribution, VPNs and troubleshooting",
        "Enterprise wireless and network assurance",
        "Security and automation in the enterprise"
      ],
      "eligibility": "CCNA-level knowledge recommended.",
      "duration": "16 weeks",
      "weeks": 16,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 65000,
        "currency": "PKR",
        "note": "Exam vouchers not included"
      },
      "exam": "Cisco ENCOR and ENARSI",
      "provider": "CS Technologies",
      "trainer": "Abdul Waheed Khan",
      "status": "upcoming",
      "popular": 5,
      "registration": {
        "url": "admissions.html?course=ccnp",
        "details": "Next batch date to be announced. Register your interest to be notified first."
      },
      "verified": true,
      "outline": [
        {
          "module": "Architecture",
          "topics": "Enterprise network design principles; on-premises vs cloud infrastructure deployments"
        },
        {
          "module": "Infrastructure: Layer 2",
          "topics": "Spanning Tree (RSTP, MSTP); static and dynamic 802.1Q trunking; static and dynamic EtherChannel; inter-VLAN routing"
        },
        {
          "module": "Infrastructure: Layer 3",
          "topics": "EIGRP, named EIGRP and EIGRP for IPv6; OSPFv2 and OSPFv3; BGP and MP-BGP"
        },
        {
          "module": "Wireless",
          "topics": "Access point modes and antenna types; WLAN configuration; troubleshooting wireless client connectivity"
        },
        {
          "module": "IP Services",
          "topics": "First-hop redundancy (HSRP, VRRP, GLBP); multicast concepts and protocols"
        },
        {
          "module": "Network Assurance",
          "topics": "Syslog, NetFlow, SPAN and RSPAN; IP SLA; SNMP"
        }
      ],
      "outlineSource": "Official CS Technologies course outline"
    },
    {
      "id": "nse4",
      "title": "Fortinet NSE 4 – FortiGate Security",
      "type": "paid",
      "track": "Networking",
      "level": "Intermediate",
      "short": "Deploy and manage FortiGate next-generation firewalls in real enterprise scenarios.",
      "description": "Learn to configure, secure and troubleshoot FortiGate firewalls, one of the most widely deployed firewall platforms in Pakistan's enterprises and ISPs.",
      "highlights": [
        "FortiGate deployment and initial configuration",
        "Firewall policies, NAT and routing",
        "SSL VPN and IPsec VPN",
        "Security profiles: web filtering, antivirus, IPS",
        "Logging, monitoring and troubleshooting"
      ],
      "eligibility": "Basic networking knowledge (CCNA level recommended).",
      "duration": "6 weeks",
      "weeks": 6,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 40000,
        "currency": "PKR",
        "note": "Exam voucher not included"
      },
      "exam": "Fortinet NSE 4",
      "provider": "CS Technologies",
      "trainer": "Abdul Waheed Khan",
      "status": "upcoming",
      "popular": 7,
      "registration": {
        "url": "admissions.html?course=nse4",
        "details": "Next batch date to be announced. Register your interest to be notified first."
      },
      "verified": true
    },
    {
      "id": "python-netauto",
      "title": "Python for Network Automation",
      "type": "paid",
      "track": "Networking",
      "level": "Intermediate",
      "short": "Automate repetitive network tasks with Python, Netmiko, NAPALM and REST APIs.",
      "description": "Stop configuring devices one by one. Learn Python from a network engineer's point of view and automate backups, configuration changes and reporting across your network.",
      "highlights": [
        "Python basics for network engineers",
        "Device automation with Netmiko and NAPALM",
        "Working with REST APIs, JSON and YAML",
        "Templating configurations with Jinja2",
        "Building small automation tools and scripts"
      ],
      "eligibility": "CCNA-level networking knowledge. No programming experience needed.",
      "duration": "6 weeks",
      "weeks": 6,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 30000,
        "currency": "PKR",
        "note": null
      },
      "exam": null,
      "provider": "CS Technologies",
      "trainer": "Abdul Waheed Khan",
      "status": "upcoming",
      "popular": 9,
      "registration": {
        "url": "admissions.html?course=python-netauto",
        "details": "Next batch date to be announced. Register your interest to be notified first."
      },
      "verified": true
    },
    {
      "id": "ceh",
      "title": "Certified Ethical Hacker (CEH v13)",
      "type": "paid",
      "track": "Cyber Security",
      "level": "Intermediate",
      "short": "Learn the tools and techniques used in real-world attacks so you can defend against them.",
      "description": "Think like a hacker to defend like a pro. You work through the full attack lifecycle in a safe lab, from reconnaissance to exploitation, and learn how to stop each step.",
      "highlights": [
        "Footprinting, reconnaissance and scanning",
        "System hacking, malware and sniffing",
        "Web application and wireless attacks",
        "Cloud, IoT and mobile security",
        "Writing findings and recommendations"
      ],
      "eligibility": "Basic networking and operating system knowledge (Security+ or CCNA level recommended).",
      "duration": "10 weeks",
      "weeks": 10,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 60000,
        "currency": "PKR",
        "note": "Exam voucher not included"
      },
      "exam": "EC-Council CEH v13",
      "provider": "CS Technologies",
      "trainer": "Malik Maaz Mehboob",
      "status": "open",
      "popular": 2,
      "registration": {
        "url": "admissions.html?course=ceh",
        "details": "Apply online or on WhatsApp and pay the PKR 2,000 registration fee to reserve a seat."
      },
      "verified": true,
      "outline": [
        {
          "module": "Introduction to Ethical Hacking",
          "topics": ""
        },
        {
          "module": "Footprinting and Reconnaissance",
          "topics": ""
        },
        {
          "module": "Scanning Networks",
          "topics": ""
        },
        {
          "module": "Enumeration",
          "topics": ""
        },
        {
          "module": "Vulnerability Analysis",
          "topics": ""
        },
        {
          "module": "System Hacking",
          "topics": ""
        },
        {
          "module": "Malware Threats",
          "topics": ""
        },
        {
          "module": "Sniffing",
          "topics": ""
        },
        {
          "module": "Social Engineering",
          "topics": ""
        },
        {
          "module": "Denial-of-Service",
          "topics": ""
        },
        {
          "module": "Session Hijacking",
          "topics": ""
        },
        {
          "module": "Evading IDS, Firewalls and Honeypots",
          "topics": ""
        },
        {
          "module": "Hacking Web Servers",
          "topics": ""
        },
        {
          "module": "Hacking Web Applications",
          "topics": ""
        },
        {
          "module": "SQL Injection",
          "topics": ""
        },
        {
          "module": "Hacking Wireless Networks",
          "topics": ""
        },
        {
          "module": "Hacking Mobile Platforms",
          "topics": ""
        },
        {
          "module": "IoT Hacking",
          "topics": ""
        },
        {
          "module": "Cloud Computing",
          "topics": ""
        },
        {
          "module": "Cryptography",
          "topics": ""
        }
      ],
      "outlineSource": "Official CS Technologies course outline"
    },
    {
      "id": "security-plus",
      "title": "CompTIA Security+ (SY0-701)",
      "type": "paid",
      "track": "Cyber Security",
      "level": "Beginner",
      "short": "A globally recognised foundation for any cyber security career.",
      "description": "Security+ gives you the core security knowledge every IT role now needs, and is the most common first step into a cyber security career.",
      "highlights": [
        "Threats, attacks and vulnerabilities",
        "Security architecture and identity management",
        "Network and cloud security basics",
        "Incident response and security operations",
        "Governance, risk and compliance"
      ],
      "eligibility": "Basic computer skills. Networking basics helpful but not required.",
      "duration": "8 weeks",
      "weeks": 8,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 40000,
        "currency": "PKR",
        "note": "Exam voucher not included"
      },
      "exam": "CompTIA Security+ SY0-701",
      "provider": "CS Technologies",
      "trainer": "Malik Maaz Mehboob",
      "status": "upcoming",
      "popular": 4,
      "registration": {
        "url": "admissions.html?course=security-plus",
        "details": "Next batch date to be announced. Register your interest to be notified first."
      },
      "verified": true
    },
    {
      "id": "soc-analyst",
      "title": "SOC Analyst (Blue Team) Bootcamp",
      "type": "paid",
      "track": "Cyber Security",
      "level": "Intermediate",
      "short": "Monitor, detect and respond to threats using SIEM tools in a simulated Security Operations Centre.",
      "description": "Work shifts in a simulated Security Operations Centre. You triage real alert data, investigate incidents and practise the daily work of a Tier 1 SOC analyst.",
      "highlights": [
        "How a Security Operations Centre works",
        "Log analysis and SIEM tools",
        "Alert triage and incident investigation",
        "Threat intelligence basics",
        "Incident reporting and escalation"
      ],
      "eligibility": "Security+ level knowledge recommended.",
      "duration": "8 weeks",
      "weeks": 8,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 55000,
        "currency": "PKR",
        "note": null
      },
      "exam": null,
      "provider": "CS Technologies",
      "trainer": "Malik Maaz Mehboob",
      "status": "upcoming",
      "popular": 6,
      "registration": {
        "url": "admissions.html?course=soc-analyst",
        "details": "Next batch date to be announced. Register your interest to be notified first."
      },
      "verified": true
    },
    {
      "id": "az104",
      "title": "Microsoft Azure Administrator (AZ-104)",
      "type": "paid",
      "track": "Cloud Computing",
      "level": "Intermediate",
      "short": "Implement, manage and monitor identity, storage, compute and networking in Microsoft Azure.",
      "description": "Learn to run real workloads on Microsoft Azure. Every topic is practised in live Azure sandboxes, so you finish with hands-on experience, not just theory.",
      "highlights": [
        "Azure identities, Entra ID and governance",
        "Storage accounts and data protection",
        "Virtual machines, containers and App Service",
        "Virtual networking and connectivity",
        "Monitoring, backup and recovery"
      ],
      "eligibility": "Basic networking and operating system knowledge. Linux basics helpful.",
      "duration": "8 weeks",
      "weeks": 8,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 45000,
        "currency": "PKR",
        "note": "Exam voucher not included"
      },
      "exam": "Microsoft AZ-104",
      "provider": "CS Technologies",
      "trainer": "Gulnaz Mushtaq",
      "status": "open",
      "popular": 3,
      "registration": {
        "url": "admissions.html?course=az104",
        "details": "Apply online or on WhatsApp and pay the PKR 2,000 registration fee to reserve a seat."
      },
      "verified": true,
      "outline": [
        {
          "module": "Course Introduction",
          "topics": "Introductions, the exam and the course outline"
        },
        {
          "module": "Administer Identity",
          "topics": "Configure Azure Active Directory; configure user and group accounts"
        },
        {
          "module": "Governance and Compliance",
          "topics": "Configure subscriptions; Azure Policy; role-based access control"
        },
        {
          "module": "Administer Azure Resources",
          "topics": "Configure resources with tools and with ARM templates"
        },
        {
          "module": "Virtual Networking",
          "topics": "Virtual networks; network security groups; Azure Firewall"
        },
        {
          "module": "Intersite Connectivity",
          "topics": "VNet peering; VPN gateway"
        },
        {
          "module": "Azure Storage",
          "topics": "Storage accounts; blob storage; storage security; Azure Files and File Sync; storage tools"
        },
        {
          "module": "Azure Virtual Machines",
          "topics": "PaaS compute options; virtual machines; VM availability; VM extensions"
        },
        {
          "module": "App Service and Containers",
          "topics": "App Service; Azure Container Instances; Azure Kubernetes Service (AKS)"
        },
        {
          "module": "Data Protection",
          "topics": "File and folder backups; VM backups"
        },
        {
          "module": "Monitoring",
          "topics": "Azure Monitor; alerts; Log Analytics; Network Watcher"
        }
      ],
      "outlineSource": "Official CS Technologies course outline"
    },
    {
      "id": "aws-saa",
      "title": "AWS Solutions Architect – Associate",
      "type": "paid",
      "track": "Cloud Computing",
      "level": "Intermediate",
      "short": "Design secure, resilient, high-performing and cost-optimised architectures on AWS.",
      "description": "Learn to design systems on Amazon Web Services the way architects do: choosing the right services and balancing security, reliability, performance and cost.",
      "highlights": [
        "Core AWS services: EC2, S3, VPC, IAM",
        "Designing secure architectures",
        "High availability and disaster recovery",
        "Databases, caching and decoupling",
        "Cost optimisation"
      ],
      "eligibility": "Basic networking and operating system knowledge. Linux basics helpful.",
      "duration": "8 weeks",
      "weeks": 8,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 50000,
        "currency": "PKR",
        "note": "Exam voucher not included"
      },
      "exam": "AWS Certified Solutions Architect – Associate",
      "provider": "CS Technologies",
      "trainer": "Gulnaz Mushtaq",
      "status": "upcoming",
      "popular": 8,
      "registration": {
        "url": "admissions.html?course=aws-saa",
        "details": "Next batch date to be announced. Register your interest to be notified first."
      },
      "verified": true
    },
    {
      "id": "rhcsa",
      "title": "Linux Administration (RHCSA)",
      "type": "paid",
      "track": "Cloud Computing",
      "level": "Beginner",
      "short": "Red Hat Enterprise Linux administration from the ground up.",
      "description": "Linux runs most of the cloud. Learn to administer Red Hat Enterprise Linux from the command line, the foundation for any cloud or DevOps career.",
      "highlights": [
        "Command line, files and permissions",
        "Users, groups and software management",
        "Storage, partitions and logical volumes",
        "Networking, firewalls and SELinux",
        "Services, scheduling and shell scripting"
      ],
      "eligibility": "Basic computer skills. No Linux experience needed.",
      "duration": "8 weeks",
      "weeks": 8,
      "mode": "On-campus + Online",
      "fee": {
        "amount": 30000,
        "currency": "PKR",
        "note": "Exam voucher not included"
      },
      "exam": "Red Hat RHCSA (EX200)",
      "provider": "CS Technologies",
      "trainer": "Gulnaz Mushtaq",
      "status": "upcoming",
      "popular": 10,
      "registration": {
        "url": "admissions.html?course=rhcsa",
        "details": "Next batch date to be announced. Register your interest to be notified first."
      },
      "verified": true
    },
    {
      "id": "it-fundamentals",
      "title": "IT Fundamentals Crash Course",
      "type": "free",
      "track": "General",
      "level": "Beginner",
      "short": "A free, two-week introduction to computers, networks, security and the cloud.",
      "description": "Not sure which IT career suits you? This free crash course gives you a taste of every track so you can choose with confidence.",
      "highlights": [
        "How computers and operating systems work",
        "Networking basics",
        "Cyber security basics",
        "What the cloud is and how it is used",
        "Choosing your career track"
      ],
      "eligibility": "Open to everyone.",
      "duration": "2 weeks (6 sessions)",
      "weeks": 2,
      "mode": "Online",
      "fee": {
        "amount": 0,
        "currency": "PKR",
        "note": null
      },
      "exam": null,
      "provider": "CS Technologies",
      "trainer": null,
      "status": "open",
      "popular": 11,
      "registration": {
        "url": "admissions.html?course=it-fundamentals",
        "details": "Free. Register to get the session links."
      },
      "verified": true
    },
    {
      "id": "networking-basics",
      "title": "Networking Basics Workshop",
      "type": "free",
      "track": "Networking",
      "level": "Beginner",
      "short": "A free, hands-on half-day workshop on real Cisco equipment.",
      "description": "Spend four hours in our lab building a small network on real Cisco routers and switches. A great way to see if networking is for you.",
      "highlights": [
        "What routers and switches do",
        "Cabling and connecting devices",
        "Basic IP addressing",
        "Testing connectivity"
      ],
      "eligibility": "Open to everyone.",
      "duration": "1 day (4 hours)",
      "weeks": 0,
      "mode": "On-campus",
      "fee": {
        "amount": 0,
        "currency": "PKR",
        "note": null
      },
      "exam": null,
      "provider": "CS Technologies",
      "trainer": "Abdul Waheed Khan",
      "status": "open",
      "popular": 12,
      "registration": {
        "url": "admissions.html?course=networking-basics",
        "details": "Free. Seats are limited, so register in advance."
      },
      "verified": true
    },
    {
      "id": "cyber-awareness",
      "title": "Cyber Security Awareness",
      "type": "free",
      "track": "Cyber Security",
      "level": "Beginner",
      "short": "Three free online sessions on staying safe online and how attacks really work.",
      "description": "Learn how phishing, password attacks and scams work, and how to protect yourself, your family and your workplace.",
      "highlights": [
        "Phishing and social engineering",
        "Passwords and two-factor authentication",
        "Safe browsing and device security",
        "Careers in cyber security"
      ],
      "eligibility": "Open to everyone.",
      "duration": "3 sessions",
      "weeks": 1,
      "mode": "Online",
      "fee": {
        "amount": 0,
        "currency": "PKR",
        "note": null
      },
      "exam": null,
      "provider": "CS Technologies",
      "trainer": "Malik Maaz Mehboob",
      "status": "open",
      "popular": 13,
      "registration": {
        "url": "admissions.html?course=cyber-awareness",
        "details": "Free. Register to get the session links."
      },
      "verified": true
    },
    {
      "id": "cloud-fundamentals",
      "title": "Cloud Fundamentals (AZ-900 prep)",
      "type": "free",
      "track": "Cloud Computing",
      "level": "Beginner",
      "short": "Free online sessions covering cloud concepts and Microsoft Azure basics.",
      "description": "Understand cloud computing and the core Azure services. Covers the topics of the Microsoft AZ-900 fundamentals exam.",
      "highlights": [
        "Cloud concepts and service models",
        "Core Azure services",
        "Security, privacy and compliance basics",
        "Pricing and support"
      ],
      "eligibility": "Open to everyone.",
      "duration": "2 weeks (4 sessions)",
      "weeks": 2,
      "mode": "Online",
      "fee": {
        "amount": 0,
        "currency": "PKR",
        "note": null
      },
      "exam": "Prepares for Microsoft AZ-900 (voucher not included)",
      "provider": "CS Technologies",
      "trainer": "Gulnaz Mushtaq",
      "status": "open",
      "popular": 14,
      "registration": {
        "url": "admissions.html?course=cloud-fundamentals",
        "details": "Free. Register to get the session links."
      },
      "verified": true
    }
  ],
  "batches": [
    {
      "courseId": "ccna",
      "label": "CCNA",
      "days": "Mon, Wed, Fri",
      "time": "7:00 to 9:00 PM",
      "start": "2026-12-07",
      "kind": "weekday",
      "status": "filling"
    },
    {
      "courseId": "ceh",
      "label": "Certified Ethical Hacker",
      "days": "Tue, Thu",
      "time": "7:00 to 9:30 PM",
      "start": "2026-12-08",
      "kind": "weekday",
      "status": "filling"
    },
    {
      "courseId": "az104",
      "label": "Microsoft Azure Administrator",
      "days": "Mon, Wed",
      "time": "7:00 to 9:30 PM",
      "start": "2026-12-09",
      "kind": "weekday",
      "status": "open"
    },
    {
      "courseId": "ccna",
      "label": "CCNA weekend",
      "days": "Sat, Sun",
      "time": "10:00 AM to 1:00 PM",
      "start": "2026-12-12",
      "kind": "weekend",
      "status": "open"
    }
  ],
  "trainers": [
    {
      "name": "Abdul Waheed Khan",
      "initials": "AW",
      "role": "Networking instructor",
      "track": "Networking",
      "certs": [
        "CCNP Enterprise",
        "CCNA",
        "Fortinet NSE 4"
      ]
    },
    {
      "name": "Malik Maaz Mehboob",
      "initials": "MM",
      "role": "Cyber security instructor",
      "track": "Cyber Security",
      "certs": [
        "CEH",
        "CompTIA Security+",
        "CompTIA CySA+"
      ]
    },
    {
      "name": "Gulnaz Mushtaq",
      "initials": "GM",
      "role": "Cloud computing instructor",
      "track": "Cloud Computing",
      "certs": [
        "AZ-104",
        "AWS Solutions Architect – Associate",
        "RHCSA"
      ]
    }
  ],
  "faq": [
    {
      "q": "Do I need an IT degree to join?",
      "a": "No. Beginner courses like CCNA, Security+ and Linux start from the basics. Basic computer skills and an interest in IT are enough. Advanced courses such as CCNP list their prerequisites on the course page."
    },
    {
      "q": "Are classes available online?",
      "a": "Yes. We run on-campus and online batches, and online students get 24/7 access to the virtual labs."
    },
    {
      "q": "Is the exam fee included?",
      "a": "No. The course fee covers training only. The official exam voucher is bought separately, and we guide you through buying and booking it. There is also a one-time registration fee of PKR 2,000."
    },
    {
      "q": "Will I get a certificate?",
      "a": "Yes. You receive a CS Technologies course completion certificate. The official vendor certification is awarded when you pass the vendor's exam."
    },
    {
      "q": "What if I miss a class?",
      "a": "Every session is recorded and uploaded to the learning portal within 24 hours, so you can catch up before the next class."
    },
    {
      "q": "Do you help with jobs?",
      "a": "Yes. After you finish, we offer CV reviews, interview preparation and referrals to our hiring partners."
    },
    {
      "q": "Do you offer government-sponsored courses?",
      "a": "Not at the moment. When a government-sponsored programme opens, it will be listed on the Courses page under Government-sponsored. Message us on WhatsApp to be notified."
    }
  ]
};
