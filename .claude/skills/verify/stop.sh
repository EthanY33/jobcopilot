#!/bin/bash
# Stops what start.sh started. "stop.sh app" leaves the Supabase stand-in running.
pkill -f "next dev --port 3000"
[ "$1" = app ] || pkill -f supabase-auth.mjs
exit 0
