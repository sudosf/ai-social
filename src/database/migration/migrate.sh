#!/bin/bash

set -a  # automatically export all variables
source ../../../.env
set +a 

echo "Running Flyway migration..."
flyway -X migrate