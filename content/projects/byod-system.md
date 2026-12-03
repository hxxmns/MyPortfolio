---
title: BYOD Registration and Monitoring System
description: Desktop app for tracking student devices in and out of campus.
tags: [JavaFX, PostgreSQL, Supabase, JDBC, Maven]
role: Backend Developer
year: "2026"
status: Completed
accent: "#7A0000"            # card + project colour (Devgress maroon)
order: 2
demo: index.html            # -> public/demos/byod-system/index.html
# github: https://github.com/your-username/devgress
# cover: cover.png          # add your own screenshot: public/images/projects/byod-system/cover.png
---
Devgress is a desktop system that tracks which student devices are inside the campus. Administrators schedule gate requests, security officers approve or reject them at the gate, and every movement is logged.

What I worked on:
• JDBC data layer and the PostgreSQL schema hosted on Supabase
• Gate request flow: pending, approved and rejected, with the resulting device logs
• Role-based access for Administrator and Security Officer accounts
• Audit logging of system actions

About the sample use: the real app is a JavaFX desktop program connected to a database, so it can't run inside a web page. The sample is a browser recreation of its main screens using fake data. Sign in with the preset accounts, approve a gate request as the officer, and watch the dashboard and activity log update.