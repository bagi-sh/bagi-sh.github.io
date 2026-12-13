---
title: "the problem of DAP stats sync"
description: "a thing that is pissing me off these days"
pubDate: 2026-11-29
category: "general"
tags: ["lastfm", "DAP"]
highlightType: project
---

So, recently dont have my now listening stats is nagging at me. something that i used to like on spotify is the discord activity, is cool to share it. since i swapped to my rockbox player (which i will make a post about later) i dont have this feature anymore

I just havent made a workaround yet cause i at least can update my stats in sessions with .scrobbler.log file, but now i want to change it. Im thinking of code a new "daemon" or some shi like this to sync my now listening. Here i will share my very first plan to get to this

firsts things first

## The hardware and OS

so, specifically my device runs on a android 4.2.2 (yes it is a cheap innioasis y1). as an advantage, it means that i can just make an ELF executable binary (and static linked), and i can use ADB. but i will need to understand better how the rockbox port is running on this. by my first research i can say that is a single-core cooperative launcher packaged on an APK with the rockbox code, the more notable difference is that doesn't runs in bare-metal.

## a plan??

what i can say is that i dont want to overcomplicate this, i already have a scrobbler to .scrobbler.log files, so it will be such a mess to deduplicate tracks across two scrobblers, so i decided that this project will only update the now listening.

here is my plan in a timeline format: at first i will execute the ELF with adb, it will manage to search the PID of the rockbox (or i can run-as org.rockbox). after this it will watch on /proc/{PID}/fd this is where rockbox store the file that it is decoding right now (im not sure if it is as a symlink or not).

my daemon, watching this folder will wait for the file to change, and after see a new file, will extract metadata from it. is important here though that the file has metadatas, especially, name artist and duration. this is cause rockbox only store the file on fd/ for just ~200ms, after this it just store all on RAM. having the duration, i can update the now listening only for the time correct

everytime that a music finishes, rockbox store on the scrobbler log. i will use it too to make sure that a track was listened at all, or paused or something like this. to be honest, stats more specific like paused, i just can't be sure at all, so i wont use.

after all this, the daemon will be ready to upload dynamically in live the now listening, by the track duration time. here is where "static linked" make more sense. SSL certificates on this version of android is no longer accepted by last fm API, thats why i will manage to bundle root certificates by the library of the rust language and cross compile for a embedded target

Also i will want to make a syncdap compatible feature. probably i will make a command on the CLI to install automatically on the DAP

## to finish

i think will be cool to dev this, since is something that i will really use and i've dying to a low-level project or at least something in a compile language, cause i've working mostly on this site and Syncdap theses days (which is both on interpreted high level language). Also, it will be my very first time working with Rust on a real project. i always thought this language was very trick (and it really is)

in general this is all, it will be fun to bring more updates soon when i write some lines
