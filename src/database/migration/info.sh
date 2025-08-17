#!/bin/bash

set -a  # automatically export all variables
source ../../../.env
set +a

echo "Getting Flyway migration info..."
flyway info