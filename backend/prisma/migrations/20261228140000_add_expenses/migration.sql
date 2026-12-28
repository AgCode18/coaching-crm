CREATE TABLE `expense_categories` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `institute_id` INTEGER NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT NULL,
  `is_active` BOOLEAN NOT NULL DEFAULT true,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  UNIQUE INDEX `expense_categories_institute_id_name_key` (`institute_id`, `name`),
  PRIMARY KEY (`id`),
  CONSTRAINT `expense_categories_institute_id_fkey` FOREIGN KEY (`institute_id`) REFERENCES `institutes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `expenses` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `institute_id` INTEGER NOT NULL,
  `category_id` INTEGER NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT NULL,
  `amount` DECIMAL(10, 2) NOT NULL,
  `payment_method` VARCHAR(30) NOT NULL,
  `expense_date` DATE NOT NULL,
  `reference_number` VARCHAR(150) NULL,
  `vendor_name` VARCHAR(150) NULL,
  `notes` TEXT NULL,
  `created_by_id` INTEGER NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,
  INDEX `expenses_institute_id_expense_date_idx` (`institute_id`, `expense_date`),
  INDEX `expenses_category_id_idx` (`category_id`),
  INDEX `expenses_created_by_id_idx` (`created_by_id`),
  PRIMARY KEY (`id`),
  CONSTRAINT `expenses_institute_id_fkey` FOREIGN KEY (`institute_id`) REFERENCES `institutes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `expenses_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `expense_categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `expenses_created_by_id_fkey` FOREIGN KEY (`created_by_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
