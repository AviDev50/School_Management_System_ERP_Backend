CREATE TABLE `fees` (
  `fee_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `class_id` int(11) NOT NULL,
  `fee_head_id` int(11) NOT NULL,
  `base_amount` decimal(10,2) NOT NULL,
  `fee_frequency` enum('monthly','quarterly','half_yearly','yearly','one_time') NOT NULL DEFAULT 'yearly',
  `total_amount` decimal(10,2) GENERATED ALWAYS AS (case when `fee_frequency` = 'monthly' then `base_amount` * 12 when `fee_frequency` = 'quarterly' then `base_amount` * 4 when `fee_frequency` = 'half_yearly' then `base_amount` * 2 else `base_amount` end) STORED,
  `academic_year` varchar(20) NOT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`fee_id`),
  UNIQUE KEY `unique_fee` (`school_id`,`class_id`,`fee_head_id`,`academic_year`),
  KEY `class_id` (`class_id`),
  KEY `idx_school_class` (`school_id`,`class_id`),
  KEY `idx_academic_year` (`academic_year`),
  KEY `idx_fee_head` (`fee_head_id`),
  CONSTRAINT `fees_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `fees_ibfk_2` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`),
  CONSTRAINT `fees_ibfk_3` FOREIGN KEY (`fee_head_id`) REFERENCES `fee_heads` (`fee_head_id`)
) ENGINE=InnoDB AUTO_INCREMENT=78 DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci	


************************************************
2- CREATE TABLE `fee_heads` (
  `fee_head_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,

  `head_name` VARCHAR(100) NOT NULL,
  `head_code` VARCHAR(50) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,

  `is_mandatory` TINYINT(4) DEFAULT 0,
  `status` TINYINT(4) DEFAULT 1,

  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (`fee_head_id`),

  UNIQUE KEY `unique_fee_head`
    (`school_id`, `head_name`),

  KEY `idx_school` (`school_id`),
  KEY `idx_status` (`status`),

  CONSTRAINT `fee_heads_ibfk_1`
    FOREIGN KEY (`school_id`)
    REFERENCES `schools` (`school_id`)
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb3
COLLATE=utf8mb3_general_ci;

*********************************************
CREATE TABLE `fee_installments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `fee_id` int(11) NOT NULL,
  `installment_no` int(11) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `end_due_date` date NOT NULL,
  `start_due_date` date NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_installment` (`fee_id`,`installment_no`),
  KEY `idx_fee_id` (`fee_id`),
  KEY `idx_due_date` (`end_due_date`),
  CONSTRAINT `fee_installments_ibfk_1` FOREIGN KEY (`fee_id`) REFERENCES `fees` (`fee_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=600 DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci	


*********************************************
4- CREATE TABLE `fine_rules` (
  `fine_rule_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `rule_name` VARCHAR(100) NOT NULL,
  `fine_type` ENUM('per_day','flat_monthly','percentage') NOT NULL,
  `fine_amount` DECIMAL(10,2) NOT NULL,
  `grace_period_days` INT(11) DEFAULT 0,
  `max_fine_cap` DECIMAL(10,2) DEFAULT NULL,
  `applicable_to` ENUM('all_fees','specific_fee_head') DEFAULT 'all_fees',
  `fee_head_id` INT(11) DEFAULT NULL,
  `status` TINYINT(4) DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`fine_rule_id`),
  KEY `fee_head_id` (`fee_head_id`),
  KEY `idx_school` (`school_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `fine_rules_ibfk_1`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `fine_rules_ibfk_2`
    FOREIGN KEY (`fee_head_id`) REFERENCES `fee_heads` (`fee_head_id`)
) ENGINE=InnoDB
AUTO_INCREMENT=29
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


************************************************************************************************************
5- CREATE TABLE `notices` (
  `notice_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `message` TEXT NOT NULL,
  `visible_to` ENUM('student','teacher','all') DEFAULT 'all',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notice_id`),
  KEY `school_id` (`school_id`),
  CONSTRAINT `notices_ibfk_1`
    FOREIGN KEY (`school_id`)
    REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

***********************************************************************************************************
CREATE TABLE `payments` (
  `payment_id` int NOT NULL AUTO_INCREMENT,
  `school_id` int NOT NULL,
  `student_id` int NOT NULL,
  `fee_id` int DEFAULT NULL,
  `transport_fee_id` int DEFAULT NULL,
  `student_fee_installment_id` int DEFAULT NULL,
  `student_transport_installment_id` int DEFAULT NULL,
  `amount` decimal(10,2) NOT NULL,
  `fine_amount` decimal(10,2) DEFAULT '0.00',
  `payment_mode` enum('online','offline','cash','cheque','dd') NOT NULL,
  `status` enum('pending','success','failed') DEFAULT 'pending',
  `transaction_ref` varchar(100) DEFAULT NULL,
  `razorpay_order_id` varchar(100) DEFAULT NULL,
  `razorpay_payment_id` varchar(100) DEFAULT NULL,
  `razorpay_signature` varchar(255) DEFAULT NULL,
  `payment_gateway` varchar(50) DEFAULT NULL,
  `paid_on` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `remarks` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` timestamp NULL DEFAULT NULL,
  
  PRIMARY KEY (`payment_id`),

  KEY `fee_id` (`fee_id`),
  KEY `student_fee_installment_id` (`student_fee_installment_id`),
  KEY `idx_student` (`student_id`),
  KEY `idx_status` (`status`),
  KEY `idx_school_date` (`school_id`,`paid_on`),
  KEY `idx_transaction` (`transaction_ref`),
  KEY `idx_razorpay_order` (`razorpay_order_id`),
  KEY `idx_transport_installment` (`student_transport_installment_id`),
  KEY `payments_ibfk_transport_fee` (`transport_fee_id`),

  CONSTRAINT `payments_ibfk_1`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),

  CONSTRAINT `payments_ibfk_2`
    FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`),

  CONSTRAINT `payments_ibfk_3`
    FOREIGN KEY (`fee_id`) REFERENCES `fees` (`fee_id`),

  CONSTRAINT `payments_ibfk_4`
    FOREIGN KEY (`student_fee_installment_id`)
    REFERENCES `student_fee_installments` (`id`),

  CONSTRAINT `payments_ibfk_transport`
    FOREIGN KEY (`student_transport_installment_id`)
    REFERENCES `student_transport_installments` (`student_transport_installment_id`),

  CONSTRAINT `payments_ibfk_transport_fee`
    FOREIGN KEY (`transport_fee_id`)
    REFERENCES `transport_fees` (`transport_fee_id`)
    
) ENGINE=InnoDB 
AUTO_INCREMENT=22
DEFAULT CHARSET=utf8mb4 
COLLATE=utf8mb4_0900_ai_ci;

******************************************************************************************
7- CREATE TABLE `permissions` (
  `permission_id` INT(11) NOT NULL AUTO_INCREMENT,
  `section` VARCHAR(50) NOT NULL,
  `key` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  PRIMARY KEY (`permission_id`),
  UNIQUE KEY `key` (`key`)
) ENGINE=InnoDB
AUTO_INCREMENT=33
DEFAULT CHARSET=utf8mb3
COLLATE=utf8mb3_general_ci;

*******************************************************************************************
CREATE TABLE `role_permissions` (
  `role` ENUM('school_admin','teacher','student','accountant') NOT NULL,
  `permission_id` INT NOT NULL,
  `school_id` INT NOT NULL,

  PRIMARY KEY (`role`, `permission_id`, `school_id`),

  KEY `permission_id` (`permission_id`),
  KEY `school_id` (`school_id`),

  CONSTRAINT `role_permissions_ibfk_1`
    FOREIGN KEY (`permission_id`)
    REFERENCES `permissions` (`permission_id`)
    ON DELETE CASCADE,

  CONSTRAINT `role_permissions_ibfk_2`
    FOREIGN KEY (`school_id`)
    REFERENCES `schools` (`school_id`)
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;

********************************************************************************************
CREATE TABLE `user_permissions` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `school_id` INT NOT NULL,
  `permission_id` INT NOT NULL,
  `is_allowed` TINYINT(1) NOT NULL DEFAULT '1',
  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP 
               ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (`id`),

  UNIQUE KEY `unique_user_permission` (`user_id`,`permission_id`,`school_id`),

  KEY `school_id` (`school_id`),
  KEY `permission_id` (`permission_id`),

  CONSTRAINT `user_permissions_ibfk_1`
    FOREIGN KEY (`user_id`)
    REFERENCES `users` (`user_id`)
    ON DELETE CASCADE,

  CONSTRAINT `user_permissions_ibfk_2`
    FOREIGN KEY (`school_id`)
    REFERENCES `schools` (`school_id`),

  CONSTRAINT `user_permissions_ibfk_3`
    FOREIGN KEY (`permission_id`)
    REFERENCES `permissions` (`permission_id`)
    ON DELETE CASCADE
)
ENGINE=InnoDB
AUTO_INCREMENT=2
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

*********************************************************************************************
CREATE TABLE `schools` (
  `school_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_name` varchar(200) NOT NULL,
  `school_code` varchar(10) DEFAULT NULL,
  `admission_seq` int(11) DEFAULT 0,
  `email` varchar(150) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`school_id`),
  UNIQUE KEY `school_code` (`school_code`)
) ENGINE=InnoDB AUTO_INCREMENT=53 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

***********************************************************************************************
10 -CREATE TABLE `school_admins` (
  `admin_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `designation` varchar(100) DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`admin_id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `school_id` (`school_id`),
  CONSTRAINT `school_admins_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `school_admins_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

**************************************************************************************************
11- CREATE TABLE `sections` (
  `section_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `class_id` int(11) NOT NULL,
  `section_name` varchar(10) NOT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`section_id`),
  UNIQUE KEY `school_id` (`school_id`,`class_id`,`section_name`),
  KEY `class_id` (`class_id`),
  CONSTRAINT `sections_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `sections_ibfk_2` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`)
) ENGINE=InnoDB AUTO_INCREMENT=70 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

*************************************************************************************************
12- CREATE TABLE `students` (
  `student_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `class_id` int(11) DEFAULT NULL,
  `section_id` int(11) DEFAULT NULL,
  `admission_no` varchar(50) NOT NULL,
  `roll_no` varchar(20) DEFAULT NULL,
  `gender` enum('male','female','other') DEFAULT NULL,
  `dob` date DEFAULT NULL,
  `mobile_number` varchar(15) DEFAULT NULL,
  `father_name` varchar(100) DEFAULT NULL,
  `mother_name` varchar(100) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `student_photo` varchar(255) DEFAULT NULL,
  `aadhar_card` varchar(255) DEFAULT NULL,
  `father_photo` varchar(255) DEFAULT NULL,
  `mother_photo` varchar(255) DEFAULT NULL,
  `religion` varchar(100) DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`student_id`),
  UNIQUE KEY `school_id` (`school_id`,`admission_no`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `class_id` (`class_id`),
  KEY `section_id` (`section_id`),
  CONSTRAINT `students_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `students_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `students_ibfk_3` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`),
  CONSTRAINT `students_ibfk_4` FOREIGN KEY (`section_id`) REFERENCES `sections` (`section_id`)
) ENGINE=InnoDB AUTO_INCREMENT=90 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	


*********************************************************************************************************
13- CREATE TABLE `student_attendance` (
  `attendance_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `class_id` int(11) NOT NULL,
  `section_id` int(11) NOT NULL,
  `attendance_date` date NOT NULL,
  `status` enum('P','A','L','H','OL') NOT NULL,
  `remarks` varchar(255) DEFAULT NULL,
  `marked_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`attendance_id`),
  UNIQUE KEY `student_id` (`student_id`,`attendance_date`),
  KEY `school_id` (`school_id`),
  KEY `class_id` (`class_id`),
  KEY `section_id` (`section_id`),
  KEY `marked_by` (`marked_by`),
  CONSTRAINT `student_attendance_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `student_attendance_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`),
  CONSTRAINT `student_attendance_ibfk_3` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`),
  CONSTRAINT `student_attendance_ibfk_4` FOREIGN KEY (`section_id`) REFERENCES `sections` (`section_id`),
  CONSTRAINT `student_attendance_ibfk_5` FOREIGN KEY (`marked_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=85 DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci	


**********************************************************************************************************
CREATE TABLE `student_fees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `student_id` int(11) NOT NULL,
  `fee_id` int(11) NOT NULL,
  `academic_year` varchar(20) NOT NULL,
  `class_id` int(11) NOT NULL,
  `assigned_amount` decimal(10,2) NOT NULL,
  `paid_amount` decimal(10,2) DEFAULT 0.00,
  `pending_amount` decimal(10,2) GENERATED ALWAYS AS (`assigned_amount` - `paid_amount`) STORED,
  `status` enum('pending','partial','paid') DEFAULT 'pending',
  `assigned_on` date DEFAULT curdate(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  `discontinued_on` date DEFAULT NULL,
  `discontinue_reason` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_student_fee` (`student_id`,`fee_id`,`academic_year`),
  KEY `fee_id` (`fee_id`),
  KEY `class_id` (`class_id`),
  KEY `idx_student` (`student_id`),
  KEY `idx_student_academic` (`student_id`,`academic_year`),
  KEY `idx_status` (`status`),
  CONSTRAINT `student_fees_ibfk_1` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`),
  CONSTRAINT `student_fees_ibfk_2` FOREIGN KEY (`fee_id`) REFERENCES `fees` (`fee_id`),
  CONSTRAINT `student_fees_ibfk_3` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`)
) ENGINE=InnoDB AUTO_INCREMENT=108 DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci
	

**************************************************************************************************************
CREATE TABLE `student_fee_installments` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `student_fee_id` int(11) NOT NULL,
  `installment_no` int(11) NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `due_date` date NOT NULL,
  `start_due_date` date NOT NULL,
  `end_due_date` date NOT NULL,
  `status` enum('pending','paid','overdue','waived') DEFAULT 'pending',
  `paid_on` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_student_installment` (`student_fee_id`,`installment_no`),
  KEY `idx_student_fee` (`student_fee_id`),
  KEY `idx_status` (`status`),
  KEY `idx_due_date` (`due_date`),
  KEY `idx_status_due` (`status`,`due_date`),
  CONSTRAINT `student_fee_installments_ibfk_1` FOREIGN KEY (`student_fee_id`) REFERENCES `student_fees` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=348 DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci	


********************************************************************************************************************
CREATE TABLE `subjects` (
  `subject_id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `subject_name` VARCHAR(100) NOT NULL,
  `assessment_model` ENUM('scholastic','co_scholastic') 
                     NOT NULL DEFAULT 'scholastic',
  `status` TINYINT DEFAULT '1',
  PRIMARY KEY (`subject_id`),
  KEY `school_id` (`school_id`),
  CONSTRAINT `subjects_ibfk_1`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB
AUTO_INCREMENT=18
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;

*******************************************************************************************************************
17- CREATE TABLE `subscription_plans` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `plan_name` varchar(100) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `duration_months` int(11) NOT NULL,
  `student_limit` int(11) DEFAULT NULL,
  `teacher_limit` int(11) DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

*******************************************************************************************************************
18- CREATE TABLE `super_admin` (3
  `super_admin_id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`super_admin_id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

********************************************************************************************************************
19- CREATE TABLE `support_tickets` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `school_id` bigint(20) DEFAULT NULL,
  `title` varchar(200) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `status` enum('open','in_progress','closed') DEFAULT 'open',
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

*********************************************************************************************************************
20- CREATE TABLE `teachers` (
  `teacher_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `qualification` varchar(100) DEFAULT NULL,
  `father_name` varchar(100) DEFAULT NULL,
  `mother_name` varchar(100) DEFAULT NULL,
  `mobile_number` varchar(15) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `experience_years` int(11) DEFAULT NULL,
  `joining_date` date DEFAULT NULL,
  `teacher_photo` varchar(255) DEFAULT NULL,
  `aadhar_card` varchar(255) DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`teacher_id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `school_id` (`school_id`),
  CONSTRAINT `teachers_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `teachers_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

***********************************************************************************************************************
21- CREATE TABLE `teacher_attendance` (
  `attendance_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `teacher_id` int(11) NOT NULL,
  `attendance_date` date NOT NULL,
  `status` enum('P','A','L','H','OL') NOT NULL,
  `remarks` varchar(255) DEFAULT NULL,
  `marked_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`attendance_id`),
  UNIQUE KEY `teacher_id` (`teacher_id`,`attendance_date`),
  KEY `school_id` (`school_id`),
  KEY `marked_by` (`marked_by`),
  CONSTRAINT `teacher_attendance_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `teacher_attendance_ibfk_2` FOREIGN KEY (`teacher_id`) REFERENCES `teachers` (`teacher_id`),
  CONSTRAINT `teacher_attendance_ibfk_3` FOREIGN KEY (`marked_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=58 DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci	


*********************************************************************************************************************
22- timetables	CREATE TABLE `timetables` (
  `timetable_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `class_id` int(11) NOT NULL,
  `section_id` int(11) NOT NULL,
  `subject_id` int(11) NOT NULL,
  `teacher_id` int(11) NOT NULL,
  `day_of_week` enum('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday') NOT NULL,
  `start_time` time NOT NULL,
  `end_time` time NOT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`timetable_id`),
  UNIQUE KEY `school_id` (`school_id`,`class_id`,`section_id`,`day_of_week`,`start_time`),
  UNIQUE KEY `uq_teacher_time` (`school_id`,`teacher_id`,`day_of_week`,`start_time`),
  KEY `class_id` (`class_id`),
  KEY `section_id` (`section_id`),
  KEY `subject_id` (`subject_id`),
  KEY `teacher_id` (`teacher_id`),
  CONSTRAINT `timetables_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `timetables_ibfk_2` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`),
  CONSTRAINT `timetables_ibfk_3` FOREIGN KEY (`section_id`) REFERENCES `sections` (`section_id`),
  CONSTRAINT `timetables_ibfk_4` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`subject_id`),
  CONSTRAINT `timetables_ibfk_5` FOREIGN KEY (`teacher_id`) REFERENCES `teachers` (`teacher_id`)
) ENGINE=InnoDB AUTO_INCREMENT=69 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

********************************************************************************************************************
23- CREATE TABLE `users` (
  `user_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `user_email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('school_admin','teacher','student','accountant','parent') NOT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `school_id` (`school_id`,`user_email`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB AUTO_INCREMENT=156 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

**********************************************************************************************************************
CREATE TABLE `accountants` (
  `accountant_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `qualification` varchar(100) DEFAULT NULL,
  `father_name` varchar(100) DEFAULT NULL,
  `mother_name` varchar(100) DEFAULT NULL,
  `mobile_number` varchar(15) DEFAULT NULL,
  `experience_years` int(11) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  `accountant_photo` varchar(255) DEFAULT NULL,
  `aadhar_card` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`accountant_id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `school_id` (`school_id`),
  CONSTRAINT `accountants_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `accountants_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

***********************************************************************************************************************
CREATE TABLE `accountant_attendance` (
  `attendance_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `accountant_id` int(11) NOT NULL,
  `attendance_date` date NOT NULL,
  `status` enum('P','A','L','H','OL') NOT NULL,
  `remarks` varchar(255) DEFAULT NULL,
  `marked_by` int(11) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`attendance_id`),
  UNIQUE KEY `accountant_id` (`accountant_id`,`attendance_date`),
  KEY `school_id` (`school_id`),
  KEY `marked_by` (`marked_by`),
  CONSTRAINT `accountant_attendance_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `accountant_attendance_ibfk_2` FOREIGN KEY (`accountant_id`) REFERENCES `accountants` (`accountant_id`),
  CONSTRAINT `accountant_attendance_ibfk_3` FOREIGN KEY (`marked_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci	

**************************************************************************************************************************
   CREATE TABLE `classes` (
  `class_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `class_name` varchar(50) NOT NULL,
  `class_order` int(11) NOT NULL,
  `class_details` text DEFAULT NULL,
  `status` tinyint(4) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`class_id`),
  UNIQUE KEY `school_id` (`school_id`,`class_name`),
  CONSTRAINT `classes_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	

****************************************************************************************************************************
CREATE TABLE `homeworks` (
  `homework_id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `teacher_id` INT NOT NULL,
  `class_id` INT NOT NULL,
  `section_id` INT NOT NULL,
  `subject_id` INT NOT NULL,

  `title` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `attachment` VARCHAR(255) DEFAULT NULL,

  `due_date` DATE NOT NULL,
  `status` TINYINT(1) NOT NULL DEFAULT 1,

  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (`homework_id`),

  KEY `idx_school` (`school_id`),
  KEY `idx_class_section` (`class_id`, `section_id`),
  KEY `idx_teacher` (`teacher_id`),
  KEY `idx_subject` (`subject_id`),

  CONSTRAINT `fk_hw_school`
    FOREIGN KEY (`school_id`)
    REFERENCES `schools` (`school_id`),

  CONSTRAINT `fk_hw_teacher`
    FOREIGN KEY (`teacher_id`)
    REFERENCES `teachers` (`teacher_id`),

  CONSTRAINT `fk_hw_class`
    FOREIGN KEY (`class_id`)
    REFERENCES `classes` (`class_id`),

  CONSTRAINT `fk_hw_section`
    FOREIGN KEY (`section_id`)
    REFERENCES `sections` (`section_id`),

  CONSTRAINT `fk_hw_subject`
    FOREIGN KEY (`subject_id`)
    REFERENCES `subjects` (`subject_id`)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


*********************************************************************************************************
CREATE TABLE `homework_students` (
  `homework_student_id` INT NOT NULL AUTO_INCREMENT,
  `homework_id` INT NOT NULL,
  `student_id` INT NOT NULL,

  `status` ENUM('assigned','submitted','checked','late')
    NOT NULL DEFAULT 'assigned',

  `submission_file` VARCHAR(255) DEFAULT NULL,
  `submitted_at` TIMESTAMP NULL DEFAULT NULL,

  `remarks` TEXT,

  `is_active` TINYINT(1) NOT NULL DEFAULT 1,

  `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (`homework_student_id`),

  UNIQUE KEY `uq_hw_student` (`homework_id`, `student_id`),
  KEY `idx_student` (`student_id`),
  KEY `idx_status` (`status`),

  CONSTRAINT `fk_hws_homework`
    FOREIGN KEY (`homework_id`)
    REFERENCES `homeworks` (`homework_id`)
    ON DELETE CASCADE,

  CONSTRAINT `fk_hws_student`
    FOREIGN KEY (`student_id`)
    REFERENCES `students` (`student_id`)
) ENGINE=InnoDB
AUTO_INCREMENT=86
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

*************************************************************************************
CREATE TABLE academic_years (
  academic_year_id INT(11) NOT NULL AUTO_INCREMENT,
  school_id INT(11) NOT NULL,
  year_name VARCHAR(20) NOT NULL,  -- "2024-25"
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_current TINYINT(4) DEFAULT 0,
  status TINYINT(4) DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (academic_year_id),
  UNIQUE KEY uq_school_year (school_id, year_name),
  CONSTRAINT fk_ay_school FOREIGN KEY (school_id) 
    REFERENCES schools(school_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

****************************************************************Exam types***********************************************************
CREATE TABLE `exam_types` (
  `exam_type_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `type_name` VARCHAR(100) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `weightage_percentage` DECIMAL(5,2) DEFAULT NULL,
  `display_order` INT(11) DEFAULT 0,
  `status` TINYINT(4) DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`exam_type_id`),
  UNIQUE KEY `unique_exam_type` (`school_id`,`type_name`),
  KEY `idx_school` (`school_id`),
  CONSTRAINT `exam_types_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


***********************************************************************Main exam table************************************************
CREATE TABLE `exams` (
  `exam_id` int(11) NOT NULL AUTO_INCREMENT,
  `school_id` int(11) NOT NULL,
  `exam_name` varchar(100) NOT NULL,
  `weightage_percentage` decimal(5,2) DEFAULT NULL,
  `term` enum('term1','term2') NOT NULL,
  `academic_year` varchar(20) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `result_date` date DEFAULT NULL,
  `status` enum('scheduled','ongoing','completed','cancelled') DEFAULT 'scheduled',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`exam_id`),
  KEY `idx_school` (`school_id`),
  CONSTRAINT `exams_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB AUTO_INCREMENT=49 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	


*****************************************************************exam_timetable(Exam Schedule)**************************************
CREATE TABLE `exam_timetable` (
  `timetable_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `exam_id` INT(11) NOT NULL,
  `class_id` INT(11) NOT NULL,
  `section_id` INT(11) NOT NULL,
  `subject_id` INT(11) NOT NULL,
  `exam_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `room_no` VARCHAR(50) DEFAULT NULL,
  `max_marks` DECIMAL(5,2) NOT NULL,
  `min_passing_marks` DECIMAL(5,2) NOT NULL,
  `instructions` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (`timetable_id`),

  KEY `idx_exam_timetable_school` (`school_id`),
  KEY `idx_exam_timetable_exam` (`exam_id`),
  KEY `idx_exam_timetable_class_section` (`class_id`,`section_id`),

  UNIQUE KEY `uk_exam_timetable_schedule`
    (`exam_id`,`class_id`,`section_id`,`subject_id`),

  CONSTRAINT `fk_exam_timetable_school`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),

  CONSTRAINT `fk_exam_timetable_exam`
    FOREIGN KEY (`exam_id`) REFERENCES `exams` (`exam_id`),

  CONSTRAINT `fk_exam_timetable_class`
    FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`),

  CONSTRAINT `fk_exam_timetable_section`
    FOREIGN KEY (`section_id`) REFERENCES `sections` (`section_id`),

  CONSTRAINT `fk_exam_timetable_subject`
    FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`subject_id`)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

*********************************************************Exam Marks(student marks)*****************************************************
CREATE TABLE `exam_marks` (
  `mark_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `timetable_id` INT(11) NOT NULL,
  `student_id` INT(11) NOT NULL,
  `marks_obtained` DECIMAL(5,2) DEFAULT NULL,
  `is_absent` TINYINT(1) DEFAULT 0,
  `remarks` VARCHAR(255) DEFAULT NULL,
  `entered_by` INT(11) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`mark_id`),
  KEY `idx_school` (`school_id`),
  UNIQUE KEY `unique_student_exam` (`timetable_id`,`student_id`),
  KEY `idx_student` (`student_id`),
  CONSTRAINT `exams_ibfk_1` FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `exam_marks_ibfk_1` FOREIGN KEY (`timetable_id`) REFERENCES `exam_timetable` (`timetable_id`),
  CONSTRAINT `exam_marks_ibfk_2` FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`),
  CONSTRAINT `exam_marks_ibfk_3` FOREIGN KEY (`entered_by`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


===================================================================
-- Main Notifications Table
-- ===================================================================
CREATE TABLE `notifications` (
  `notification_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `sender_id` INT(11) NOT NULL,
  
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT NOT NULL,
  
  `status` TINYINT(1) NOT NULL DEFAULT 1,
  
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  
  PRIMARY KEY (`notification_id`),
  KEY `idx_school` (`school_id`),
  KEY `idx_sender` (`sender_id`),
  KEY `idx_created` (`created_at`),
  KEY `idx_status` (`status`),
  
  CONSTRAINT `notifications_ibfk_1`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `notifications_ibfk_2`
    FOREIGN KEY (`sender_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ===================================================================
-- Notification Recipients Table
-- ===================================================================
CREATE TABLE `notification_recipients` (
  `notification_recipient_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `notification_id` INT(11) NOT NULL,
  `recipient_id` INT(11) NOT NULL,
  
  `is_read` TINYINT(1) DEFAULT 0,
  `read_at` TIMESTAMP NULL DEFAULT NULL,
  
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  
  PRIMARY KEY (`notification_recipient_id`),
  UNIQUE KEY `unique_notification_recipient` (`notification_id`, `recipient_id`),
  KEY `idx_recipient_read` (`recipient_id`, `is_read`),
  KEY `idx_notification` (`notification_id`),
  KEY `idx_school_recipient_read` (`school_id`, `recipient_id`, `is_read`),
  
  CONSTRAINT `notification_recipients_ibfk_1`
    FOREIGN KEY (`notification_id`)
    REFERENCES `notifications` (`notification_id`)
    ON DELETE CASCADE,
  CONSTRAINT `notification_recipients_ibfk_2`
    FOREIGN KEY (`recipient_id`) 
    REFERENCES `users` (`user_id`),
  CONSTRAINT `notification_recipients_ibfk_3`
    FOREIGN KEY (`school_id`) 
    REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ===================================================================
-- Notification Targets Table
-- ===================================================================
CREATE TABLE `notification_targets` (
  `notification_target_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL, 
  `notification_id` INT(11) NOT NULL,
  
  `target_type` ENUM('individual','class_section','class','role_based','school_wide') NOT NULL,
  `target_user_id` INT(11) DEFAULT NULL,
  `class_id` INT(11) DEFAULT NULL,
  `section_id` INT(11) DEFAULT NULL,
  `role` ENUM('school_admin','teacher','student','accountant','parent') DEFAULT NULL,
  
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  
  PRIMARY KEY (`notification_target_id`),
  KEY `idx_school` (`school_id`), 
  KEY `idx_notification` (`notification_id`),
  KEY `idx_class` (`class_id`),
  KEY `idx_section` (`section_id`),
  KEY `idx_target_user` (`target_user_id`),
  KEY `idx_target_type` (`target_type`),
  
  CONSTRAINT `notification_targets_ibfk_1` 
    FOREIGN KEY (`notification_id`) 
    REFERENCES `notifications` (`notification_id`) 
    ON DELETE CASCADE,
  CONSTRAINT `notification_targets_ibfk_2` 
    FOREIGN KEY (`class_id`) 
    REFERENCES `classes` (`class_id`),
  CONSTRAINT `notification_targets_ibfk_3` 
    FOREIGN KEY (`section_id`) 
    REFERENCES `sections` (`section_id`),
  CONSTRAINT `notification_targets_ibfk_4`
    FOREIGN KEY (`school_id`) 
    REFERENCES `schools` (`school_id`),
  CONSTRAINT `notification_targets_ibfk_5`
    FOREIGN KEY (`target_user_id`)
    REFERENCES `users` (`user_id`),
    
  CONSTRAINT `chk_individual_target`
    CHECK (
      target_type != 'individual' OR 
      (target_user_id IS NOT NULL AND class_id IS NULL AND section_id IS NULL AND role IS NULL)
    ),
  CONSTRAINT `chk_class_section_target`
    CHECK (
      target_type != 'class_section' OR 
      (class_id IS NOT NULL AND section_id IS NOT NULL AND target_user_id IS NULL AND role IS NULL)
    ),
  CONSTRAINT `chk_class_target`
    CHECK (
      target_type != 'class' OR 
      (class_id IS NOT NULL AND section_id IS NULL AND target_user_id IS NULL AND role IS NULL)
    ),
  CONSTRAINT `chk_role_based_target`
    CHECK (
      target_type != 'role_based' OR 
      (role IS NOT NULL AND class_id IS NULL AND section_id IS NULL AND target_user_id IS NULL)
    ),
  CONSTRAINT `chk_school_wide_target`
    CHECK (
      target_type != 'school_wide' OR 
      (class_id IS NULL AND section_id IS NULL AND target_user_id IS NULL AND role IS NULL)
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ===================================================================
-- Notification device_tokens Table
-- ===================================================================
device_tokens	CREATE TABLE `device_tokens` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `device_token` text NOT NULL,
  `device_type` enum('android','ios','web') NOT NULL,
  `is_active` tinyint(1) DEFAULT 1,
  `created_at` timestamp NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_user_device_type` (`user_id`,`device_type`),
  KEY `idx_user_active` (`user_id`,`is_active`),
  CONSTRAINT `device_tokens_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=134 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci	


/////////////////////////////////////////////////////////////////////////////////////
CREATE TABLE co_scholastic_grades (
  co_scholastic_grades_id INT AUTO_INCREMENT,
  school_id INT NOT NULL,
  student_id INT NOT NULL,
  subject_id INT NOT NULL,
  term ENUM('term1', 'term2') NOT NULL,
  grade ENUM('A1','A2','B1','B2','C1','C2','D') NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  
  PRIMARY KEY (co_scholastic_grades_id),
  UNIQUE KEY unique_student_subject_term (student_id, subject_id, term, academic_year),
  KEY idx_school (school_id),
  KEY idx_student (student_id),
  KEY idx_subject (subject_id),
  
  CONSTRAINT co_scholastic_grades_ibfk_1 
    FOREIGN KEY (school_id) REFERENCES schools(school_id) 
    ON DELETE RESTRICT ON UPDATE CASCADE,
    
  CONSTRAINT co_scholastic_grades_ibfk_2 
    FOREIGN KEY (student_id) REFERENCES students(student_id) 
    ON DELETE RESTRICT ON UPDATE CASCADE,
    
  CONSTRAINT co_scholastic_grades_ibfk_3 
    FOREIGN KEY (subject_id) REFERENCES subjects(subject_id) 
    ON DELETE RESTRICT ON UPDATE CASCADE
    
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

//////////////////////////////////////////////////////////////////////////////////////////////

CREATE TABLE `transport_routes` (
  `transport_route_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `route_name` VARCHAR(100) NOT NULL,
  `vehicle_no` VARCHAR(50) DEFAULT NULL,
  `driver_name` VARCHAR(100) DEFAULT NULL,
  `driver_phone` VARCHAR(15) DEFAULT NULL,
  `status` TINYINT(4) DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (`transport_route_id`),
  UNIQUE KEY `unique_route` (`school_id`, `route_name`),
  KEY `idx_school` (`school_id`),

  CONSTRAINT `transport_routes_ibfk_1`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

/////////////////////////////////////////////////////////////////////////////////////////
CREATE TABLE transport_route_stops (
  transport_route_stop_id INT NOT NULL AUTO_INCREMENT,
  transport_route_id INT NOT NULL,
  school_id INT NOT NULL,
  stop_name VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  distance_km DECIMAL(6,2) DEFAULT NULL,
  base_amount DECIMAL(10,2) NOT NULL,
  fee_frequency ENUM('monthly','quarterly','half_yearly','yearly','one_time')
    COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'monthly',
  fee_head_id INT NOT NULL,
  status TINYINT DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (transport_route_stop_id),

  UNIQUE KEY unique_stop (transport_route_id, stop_name),

  KEY idx_school (school_id),
  KEY idx_route (transport_route_id),
  KEY idx_fee_head (fee_head_id),

  CONSTRAINT transport_route_stops_ibfk_1
    FOREIGN KEY (transport_route_id)
    REFERENCES transport_routes (transport_route_id),

  CONSTRAINT transport_route_stops_ibfk_2
    FOREIGN KEY (school_id)
    REFERENCES schools (school_id),

  CONSTRAINT transport_route_stops_ibfk_3
    FOREIGN KEY (fee_head_id)
    REFERENCES fee_heads (fee_head_id)

) ENGINE=InnoDB
AUTO_INCREMENT=3
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

/////////////////////////////////////////////////////////////////////////////////////////
CREATE TABLE `transport_fees` (
  `transport_fee_id` INT(11) NOT NULL AUTO_INCREMENT,
  `school_id` INT(11) NOT NULL,
  `transport_route_stop_id` INT(11) NOT NULL,
  `fee_head_id` INT(11) NOT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `base_amount` DECIMAL(10,2) NOT NULL,
  `fee_frequency` ENUM('monthly','quarterly','half_yearly','yearly','one_time') NOT NULL DEFAULT 'monthly',
  `total_amount` DECIMAL(10,2) GENERATED ALWAYS AS (
    CASE
      WHEN `fee_frequency` = 'monthly'     THEN `base_amount` * 12
      WHEN `fee_frequency` = 'quarterly'   THEN `base_amount` * 4
      WHEN `fee_frequency` = 'half_yearly' THEN `base_amount` * 2
      WHEN `fee_frequency` = 'yearly'      THEN `base_amount` * 1
      WHEN `fee_frequency` = 'one_time'    THEN `base_amount` * 1
      ELSE `base_amount`
    END
  ) STORED,
  `status` TINYINT(4) DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (`transport_fee_id`),
  UNIQUE KEY `unique_transport_fee` (`school_id`, `transport_route_stop_id`, `academic_year`),
  KEY `idx_school` (`school_id`),
  KEY `idx_stop` (`transport_route_stop_id`),
  KEY `idx_fee_head` (`fee_head_id`),
  KEY `idx_academic_year` (`academic_year`),

  CONSTRAINT `transport_fees_ibfk_1`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `transport_fees_ibfk_2`
    FOREIGN KEY (`transport_route_stop_id`) REFERENCES `transport_route_stops` (`transport_route_stop_id`),
  CONSTRAINT `transport_fees_ibfk_3`
    FOREIGN KEY (`fee_head_id`) REFERENCES `fee_heads` (`fee_head_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

///////////////////////////////////////////////////////////////////////////////////
CREATE TABLE student_transport (
  student_transport_id INT NOT NULL AUTO_INCREMENT,
  student_id INT NOT NULL,
  school_id INT NOT NULL,
  transport_route_id INT NOT NULL,
  transport_route_stop_id INT NOT NULL,
  academic_year VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  academic_year_end DATE NOT NULL,
  assigned_on DATE NOT NULL,
  is_active TINYINT(1) DEFAULT 1,
  discontinued_on DATE DEFAULT NULL,
  discontinue_reason VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP 
    ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (student_transport_id),

  UNIQUE KEY unique_student_transport (student_id, academic_year),

  KEY idx_school (school_id),
  KEY idx_route (transport_route_id),
  KEY idx_stop (transport_route_stop_id),
  KEY idx_active (is_active),

  CONSTRAINT student_transport_ibfk_1
    FOREIGN KEY (student_id)
    REFERENCES students (student_id),

  CONSTRAINT student_transport_ibfk_2
    FOREIGN KEY (school_id)
    REFERENCES schools (school_id),

  CONSTRAINT student_transport_ibfk_3
    FOREIGN KEY (transport_route_id)
    REFERENCES transport_routes (transport_route_id),

  CONSTRAINT student_transport_ibfk_4
    FOREIGN KEY (transport_route_stop_id)
    REFERENCES transport_route_stops (transport_route_stop_id)

) ENGINE=InnoDB
AUTO_INCREMENT=4
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;

////////////////////////////////////////////////////////////////////////
CREATE TABLE `student_transport_fees` (
  `student_transport_fee_id` INT(11) NOT NULL AUTO_INCREMENT,
  `student_transport_id` INT(11) NOT NULL,
  `student_id` INT(11) NOT NULL,
  `school_id` INT(11) NOT NULL,
  `transport_fee_id` INT(11) NOT NULL,
  `academic_year` VARCHAR(20) NOT NULL,
  `assigned_amount` DECIMAL(10,2) NOT NULL,
  `paid_amount` DECIMAL(10,2) DEFAULT 0.00,
  `pending_amount` DECIMAL(10,2) GENERATED ALWAYS AS (`assigned_amount` - `paid_amount`) STORED,
  `status` ENUM('pending','partial','paid') DEFAULT 'pending',
  `assigned_on` DATE NOT NULL DEFAULT (CURRENT_DATE),
  `discontinued_on` DATE DEFAULT NULL,
  `discontinue_reason` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (`student_transport_fee_id`),
  UNIQUE KEY `unique_student_transport_fee` (`student_id`, `transport_fee_id`, `academic_year`),
  KEY `idx_school` (`school_id`),
  KEY `idx_student` (`student_id`),
  KEY `idx_transport_fee` (`transport_fee_id`),
  KEY `idx_student_transport` (`student_transport_id`),
  KEY `idx_status` (`status`),

  CONSTRAINT `student_transport_fees_ibfk_1`
    FOREIGN KEY (`student_transport_id`) REFERENCES `student_transport` (`student_transport_id`),
  CONSTRAINT `student_transport_fees_ibfk_2`
    FOREIGN KEY (`student_id`) REFERENCES `students` (`student_id`),
  CONSTRAINT `student_transport_fees_ibfk_3`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`),
  CONSTRAINT `student_transport_fees_ibfk_4`
    FOREIGN KEY (`transport_fee_id`) REFERENCES `transport_fees` (`transport_fee_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


/////////////////////////////////////////////////////////////////////////////
CREATE TABLE `student_transport_installments` (
  `student_transport_installment_id` INT(11) NOT NULL AUTO_INCREMENT,
  `student_transport_fee_id` INT(11) NOT NULL,
  `school_id` INT(11) NOT NULL,
  `installment_no` INT(11) NOT NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `due_date` DATE NOT NULL,
  `start_due_date` DATE NOT NULL,
  `end_due_date` DATE NOT NULL,
  `status` ENUM('pending','paid','overdue','waived') DEFAULT 'pending',
  `paid_on` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,

  PRIMARY KEY (`student_transport_installment_id`),
  UNIQUE KEY `unique_transport_installment` (`student_transport_fee_id`, `installment_no`),
  KEY `idx_school` (`school_id`),
  KEY `idx_student_transport_fee` (`student_transport_fee_id`),
  KEY `idx_status` (`status`),
  KEY `idx_due_date` (`due_date`),
  KEY `idx_status_due` (`status`, `due_date`),

  CONSTRAINT `student_transport_installments_ibfk_1`
    FOREIGN KEY (`student_transport_fee_id`) REFERENCES `student_transport_fees` (`student_transport_fee_id`)
    ON DELETE CASCADE,
  CONSTRAINT `student_transport_installments_ibfk_2`
    FOREIGN KEY (`school_id`) REFERENCES `schools` (`school_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE school_grade_rules (
  school_grade_rule_id INT AUTO_INCREMENT PRIMARY KEY,
  school_id INT NOT NULL,
  min_percentage DECIMAL(5,2) NOT NULL,
  max_percentage DECIMAL(5,2) NOT NULL,
  grade VARCHAR(5) NOT NULL,
  grade_point DECIMAL(3,1) NOT NULL,
  
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  
  KEY idx_school (school_id),
  CONSTRAINT fk_sgr_school 
    FOREIGN KEY (school_id) REFERENCES schools(school_id)
);

CREATE TABLE `cms_pages` (
  `cms_page_id` INT NOT NULL AUTO_INCREMENT,  -- table name se match
  `page_type` ENUM('privacy_policy', 'terms_conditions', 'about_us') NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `content` LONGTEXT NOT NULL,
  `status` TINYINT(1) DEFAULT 1,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`cms_page_id`),
  UNIQUE KEY `unique_page_type` (`page_type`)
)

CREATE TABLE `certificate_templates` (
  `certificate_template_id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `template_name` VARCHAR(200) NOT NULL,
  `certificate_type` VARCHAR(100) NOT NULL,
  `template_body` LONGTEXT NOT NULL,
  `header_text` VARCHAR(500) DEFAULT NULL,
  `footer_text` VARCHAR(500) DEFAULT NULL,
  `signature_label` VARCHAR(100) DEFAULT NULL,
  `page_size` ENUM('A4','A5','Letter') DEFAULT 'A4',
  `is_active` TINYINT DEFAULT 1,
  `created_by` INT NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`certificate_template_id`),
  KEY `idx_school` (`school_id`),
  CONSTRAINT `fk_ct_school` FOREIGN KEY (`school_id`) REFERENCES `schools`(`school_id`),
  CONSTRAINT `fk_ct_user` FOREIGN KEY (`created_by`) REFERENCES `users`(`user_id`)
)


CREATE TABLE `student_certificates` (
  `student_certificate_id` INT NOT NULL AUTO_INCREMENT,
  `school_id` INT NOT NULL,
  `student_id` INT NOT NULL,
  `certificate_template_id` INT NOT NULL,
  `certificate_no` VARCHAR(100) NOT NULL,
  `issued_date` DATE NOT NULL,
  `generated_by` INT NOT NULL,
  `remarks` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`student_certificate_id`),
  UNIQUE KEY `unique_cert_no` (`school_id`, `certificate_no`),
  KEY `idx_student` (`student_id`),
  KEY `idx_template` (`certificate_template_id`),
  CONSTRAINT `fk_sc_school` FOREIGN KEY (`school_id`) REFERENCES `schools`(`school_id`),
  CONSTRAINT `fk_sc_student` FOREIGN KEY (`student_id`) REFERENCES `students`(`student_id`),
  CONSTRAINT `fk_sc_template` FOREIGN KEY (`certificate_template_id`) REFERENCES `certificate_templates`(`certificate_template_id`),
  CONSTRAINT `fk_sc_user` FOREIGN KEY (`generated_by`) REFERENCES `users`(`user_id`)
)

