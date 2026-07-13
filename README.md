# Tailoring Management for ERPNext

A custom ERPNext v15 & v16 application for managing custom tailoring workshops.

## Features

1. **Intake & Measurements Form**: Dual Top (Shirt) and Bottom (Pant) custom measurement tracking with extensive styling options in both Hindi and English context, including fabric image capture.
2. **Tailoring Billing System**: Custom ledger for itemizing shirts, pants, and other clothing types with Kasar (discount) and due calculations.
3. **Fabric Inventory Entry**: Logs fabric roll (Taka/Thaan) dimensions, meters, rates, and values.
4. **Workshop Pipeline Controller (Roles Dashboard)**:
   * **Shop Counter (Admin)**: Create bills, register measurements, check delivery alerts.
   * **Cutting Master**: Print cutting slips and mark items as "Cut".
   * **Stitching Workshop (Shirt/Pant Making)**: Queue for tailors to see dimensions and mark items "Stitched".
   * **Kaj Buttoning**: Dedicated queue for buttons and buttonholes.
   * **Press & QC**: Final steam pressing and packaging tracking.
5. **Integrated Messaging**: Quick action button to trigger templated WhatsApp and SMS messages via `wa.me` links.

## Installation

Add the app to your bench:
```bash
bench get-app https://github.com/nexgenerptechnologies/Tailoring-Management.git
```

Install it on your site:
```bash
bench --site [your-site-name] install-app tailoring_management
```

Run migration and restart:
```bash
bench migrate
bench restart
```
