# Overdue responses report generator

## Prerequisites

Before running the tool, complete the following steps:

1. **Install dependencies**

   ```bash
   pnpm install
   ```

2. **Configure environment variables**

   Create a `.env` file based on the provided `.env.example` file.

   ```bash
   cp .env.example .env
   ```

   Retrieve the required values from the AWS Console and update your `.env` file.

   ```env
   AWS_PROFILE="<env>"
   AWS_REGION="ca-central-1"

   DATABASE_NAME="forms"
   DATABASE_CLUSTER_RESOURCE_ARN="<arn:aws:rds:ca-central-1:...>"
   DATABASE_CREDENTIALS_SECRET_ARN="<arn:aws:secretsmanager:ca-central-1:...>"
   ```

3. **Log in to the appropriate AWS environment**

   Authenticate using the AWS SSO profile corresponding to the environment you want to access:

   ```bash
   aws sso login --profile <env>
   ```

   Make sure the `AWS_PROFILE` variable in your `.env` file is set to the same profile name. This ensures the tool uses the appropriate AWS credentials when connecting to the database.

## Usage

Once all prerequisites are completed, run:

```bash
pnpm generate
```

The tool will execute using the environment variables and AWS profile configured in your current shell.

Upon successful execution, a `results.csv` file containing the generated results will be created in the project directory.

## Important

- The `.env` and `results.csv` files are excluded from Git through `.gitignore`.
- Ensure you are using the correct environment credentials before running the command.