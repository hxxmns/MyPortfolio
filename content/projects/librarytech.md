---
title: Library Tech
description: Desktop app for managing books, borrowers and circulation.
tags: [C#, .NET, MySQL]
role: Developer
year: "2023"
status: Completed
accent: "#A07CFF"            # card + project colour (Library Tech violet)
order: 3
demo: index.html            # -> public/demos/library-tech/index.html
github: https://github.com/hxxmns/Library-Management-System
# cover: cover.png          # add your own screenshot: public/images/projects/librarytech/cover.png
---
Library Tech is a desktop system for running a small library. Administrators manage the book catalogue, register students as borrowers, and issue, return or mark books as lost, while students can sign in with their own account.

What I worked on:
• C# application built on the .NET SDK
• MySQL database (librarytech) with six InnoDB tables: users, authors, genres, students, books and issue_book
• Foreign keys with cascading updates and deletes, so removing a book also clears its issue records
• Book catalogue with add, delete and search by title or ISBN
• Circulation flow: issued, returned and lost, with overdue tracking and copy availability checks
• Role-based access for Administrator and Student accounts

About the sample use: the real app is a C# desktop program connected to a MySQL database, so it can't run inside a web page. The sample is a simplified browser recreation of its main screens using fake data, built only for demo purposes, so it is not the full desktop experience. Sign in with admin / admin123 or student / student123, issue and return a book, and watch the dashboard and overdue count update.