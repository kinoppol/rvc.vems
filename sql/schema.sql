-- ============================================================
--  VEMS — วิทยาลัยอาชีวศึกษาร้อยเอ็ด
--  Database Schema + Seed Data
--  MariaDB 10.4+  /  MySQL 8+
-- ============================================================

CREATE DATABASE IF NOT EXISTS rvc_vems
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rvc_vems;

-- ── users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100)  NOT NULL,
  role          VARCHAR(50)   NOT NULL DEFAULT 'เจ้าหน้าที่',
  dept          VARCHAR(100)  NOT NULL DEFAULT '',
  email         VARCHAR(100)  NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  is_admin      TINYINT(1)    NOT NULL DEFAULT 0,
  is_active     TINYINT(1)    NOT NULL DEFAULT 1,
  created_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ── items (กลุ่ม 1 & 2) ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS items (
  id          VARCHAR(10)  NOT NULL PRIMARY KEY,
  item_group  TINYINT      NOT NULL COMMENT '1 or 2',
  item_no     VARCHAR(10)  NOT NULL,
  title       VARCHAR(255) NOT NULL,
  subtitle    VARCHAR(255) NOT NULL DEFAULT '',
  item_type   VARCHAR(20)  NOT NULL DEFAULT 'general' COMMENT 'general|project|target',
  sort_order  INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB;

-- ── assignments (item → user) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS assignments (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  item_id      VARCHAR(10) NOT NULL,
  user_id      INT         NULL,
  assigned_by  INT         NULL,
  assigned_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_item (item_id),
  FOREIGN KEY (item_id)     REFERENCES items(id),
  FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ── submissions ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS submissions (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  item_id       VARCHAR(10)                              NOT NULL,
  round         TINYINT                                  NOT NULL COMMENT '1 or 2',
  fiscal_year   VARCHAR(4)                               NOT NULL DEFAULT '2569',
  status        ENUM('done','pending','overdue','none')  NOT NULL DEFAULT 'none',
  form_data     JSON                                     NULL,
  submitted_by  INT                                      NULL,
  submitted_at  TIMESTAMP                                NULL,
  updated_at    TIMESTAMP                                NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sub (item_id, round, fiscal_year),
  FOREIGN KEY (item_id)      REFERENCES items(id),
  FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ── submission_files ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS submission_files (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  submission_id   INT          NOT NULL,
  stored_name     VARCHAR(255) NOT NULL,
  original_name   VARCHAR(255) NOT NULL,
  file_size       INT          NOT NULL,
  mime_type       VARCHAR(100) NOT NULL,
  uploaded_by     INT          NULL,
  uploaded_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (submission_id) REFERENCES submissions(id) ON DELETE CASCADE,
  FOREIGN KEY (uploaded_by)   REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ── audit_log ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT          NULL,
  user_name   VARCHAR(100) NOT NULL,
  action      VARCHAR(50)  NOT NULL COMMENT 'save|edit|assign|user|login|logout',
  item_id     VARCHAR(10)  NULL,
  item_title  VARCHAR(255) NULL,
  round       TINYINT      NULL,
  details     TEXT         NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
--  SEED DATA
-- ============================================================

-- ── users (password = "vems1234" for all, admin = "admin1234") ──
INSERT IGNORE INTO users (id, name, role, dept, email, password_hash, is_admin) VALUES
(1,  'ผู้ดูแลระบบ',          'ผู้ดูแลระบบ',  'ฝ่ายสารสนเทศ',     'admin@roiet.ac.th',    '$2y$12$eLp1bwRg5r6sW8HZkJh0fOr0kYi/9kZ0Y7l.6mQp9FYMiQVA0mEri', 1),
(2,  'นางสาวมณี จันทร์ดี',   'หัวหน้างาน',   'งานทะเบียน',        'mani@roiet.ac.th',     '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(3,  'นายสมชาย บุญมี',       'เจ้าหน้าที่',  'งานทะเบียน',        'somchai@roiet.ac.th',  '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(4,  'นางสาวอรทัย ศรีดี',    'เจ้าหน้าที่',  'งานแนะแนว',         'arathai@roiet.ac.th',  '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(5,  'นางวิไล พรหมดี',       'หัวหน้างาน',   'งานประกันคุณภาพ',   'wilai@roiet.ac.th',    '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(6,  'นายประเสริฐ มีสุข',    'เจ้าหน้าที่',  'งานวัดผล',           'prasert@roiet.ac.th',  '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(7,  'นางสาวสุภา แสนดี',     'หัวหน้างาน',   'ฝ่ายวิชาการ',       'supa@roiet.ac.th',     '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(8,  'นายสมศักดิ์ ใจดี',     'หัวหน้างาน',   'งานปกครอง',         'somsak@roiet.ac.th',   '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(9,  'นางรุ่งทิพย์ โสภา',    'ครูผู้สอน',    'ฝ่ายวิชาการ',       'rungtip@roiet.ac.th',  '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(10, 'นายวิชัย ดีมาก',       'หัวหน้าฝ่าย', 'ฝ่ายแผนงาน',        'wichai@roiet.ac.th',   '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(11, 'นางสาวพรทิพย์ งามดี',  'เจ้าหน้าที่',  'ฝ่ายแผนงาน',        'pontip@roiet.ac.th',   '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(12, 'นายอนุชา ทำดี',        'เจ้าหน้าที่',  'งานกิจกรรม',        'anucha@roiet.ac.th',   '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(13, 'นายธีรวัฒน์ ช่างกล',   'ครูผู้สอน',    'แผนกช่างยนต์',      'teerawat@roiet.ac.th', '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(14, 'นายสมบัติ รักดี',      'เจ้าหน้าที่',  'งานทวิภาคี',        'sombat@roiet.ac.th',   '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0),
(15, 'นางประภา สุขใส',       'เจ้าหน้าที่',  'ฝ่ายแผนงาน',        'prapa@roiet.ac.th',    '$2y$12$7bX9F2gH3kL5mN8pQ1rT4uV6wY0zA2bC4dE6fG8hI0jK2lM4nO6pQ8', 0);

-- ── items group 1 ─────────────────────────────────────────────
INSERT IGNORE INTO items VALUES
('g1-01', 1, '1.1', 'ข้อมูลจำนวนผู้เรียนแรกเข้า',         'ปีการศึกษา 2567–2568',               'general', 1),
('g1-02', 1, '1.2', 'ข้อมูลผู้สำเร็จการศึกษา',             'ปีการศึกษา 2567',                    'general', 2),
('g1-03', 1, '1.3', 'สาขาวิชาที่มีผู้สนใจมากที่สุด',       'ปีการศึกษา 2568',                    'general', 3),
('g1-04', 1, '1.4', 'ข้อมูลการประกันคุณภาพการศึกษา',       'ผลการประเมิน สมศ.',                  'general', 4),
('g1-05', 1, '1.5', 'ผลการทดสอบทางการศึกษา V-net',         'ปีการศึกษา 2567',                    'general', 5),
('g1-06', 1, '1.6', 'การสร้างโอกาสทางการศึกษา',            'รูปแบบการจัดการเรียนการสอน',         'general', 6),
('g1-07', 1, '1.7', 'สภาพแวดล้อมภายนอกสถานศึกษา',         'ปัจจัยเสี่ยงในรัศมี 600 ม.',         'general', 7),
('g1-08', 1, '1.8', 'แบบอย่างที่ดี / นวัตกรรม',            'Best Practice & Innovation',         'general', 8),
('g1-09', 1, '1.9', 'สิ่งที่ต้องการพัฒนาเร่งด่วน',         'ระยะเร่งด่วน ทุกด้าน',              'general', 9);

-- ── items group 2 ─────────────────────────────────────────────
INSERT IGNORE INTO items VALUES
('g2-01', 2, 'ป.1', 'โครงการพัฒนาชายแดนใต้',              'โครงการเชิงนโยบายเฉพาะพื้นที่',      'project', 1),
('g2-02', 2, 'ป.2', 'แผนการศึกษาแห่งชาติ 2560–2579',      'เป้าหมายและตัวชี้วัด 5 ด้าน',        'target',  2),
('g2-03', 2, 'ป.3', 'โครงการทวิภาคีคุณภาพสูง',             'โครงการเชิงนโยบาย',                 'project', 3),
('g2-04', 2, 'ป.4', 'เป้าหมายการให้บริการหน่วยงาน',        'ผลสัมฤทธิ์การใช้จ่ายงบประมาณ',      'target',  4),
('g2-05', 2, 'ป.5', 'ศูนย์ Fix it – จิตอาสา',             'ภารกิจเฉพาะ',                       'project', 5),
('g2-06', 2, 'ป.6', 'โครงการยานยนต์ไฟฟ้า EV',             'โครงการเชิงนโยบาย',                 'project', 6),
('g2-07', 2, 'ป.7', 'ศูนย์บ่มเพาะวิชาชีพ CVM',            'โครงการเชิงนโยบาย',                 'project', 7);

-- ── assignments ───────────────────────────────────────────────
INSERT IGNORE INTO assignments (item_id, user_id, assigned_by) VALUES
('g1-01', 2,  1), ('g1-02', 3,  1), ('g1-03', 4,  1),
('g1-04', 5,  1), ('g1-05', 6,  1), ('g1-06', 7,  1),
('g1-07', 8,  1), ('g1-08', 9,  1), ('g1-09', NULL, NULL),
('g2-01', 10, 1), ('g2-02', 11, 1), ('g2-03', 14, 1),
('g2-04', 15, 1), ('g2-05', 12, 1), ('g2-06', 13, 1),
('g2-07', NULL, NULL);

-- ── submissions (initial status from prototype) ───────────────
INSERT IGNORE INTO submissions (item_id, round, fiscal_year, status, submitted_by, submitted_at) VALUES
('g1-01', 1, '2569', 'done',    2,  '2569-06-15 09:00:00'),
('g1-01', 2, '2569', 'pending', NULL, NULL),
('g1-02', 1, '2569', 'done',    3,  '2569-06-10 10:00:00'),
('g1-02', 2, '2569', 'done',    3,  '2569-06-26 08:15:00'),
('g1-03', 1, '2569', 'done',    4,  '2569-06-20 15:50:00'),
('g1-03', 2, '2569', 'pending', NULL, NULL),
('g1-04', 1, '2569', 'pending', NULL, NULL),
('g1-04', 2, '2569', 'none',    NULL, NULL),
('g1-05', 1, '2569', 'done',    6,  '2569-06-24 14:20:00'),
('g1-05', 2, '2569', 'pending', NULL, NULL),
('g1-06', 1, '2569', 'pending', NULL, NULL),
('g1-06', 2, '2569', 'none',    NULL, NULL),
('g1-07', 1, '2569', 'overdue', NULL, NULL),
('g1-07', 2, '2569', 'none',    NULL, NULL),
('g1-08', 1, '2569', 'done',    9,  '2569-06-25 16:45:00'),
('g1-08', 2, '2569', 'done',    9,  '2569-06-25 16:45:00'),
('g1-09', 1, '2569', 'none',    NULL, NULL),
('g1-09', 2, '2569', 'none',    NULL, NULL),
('g2-01', 1, '2569', 'done',    10, '2569-06-22 09:30:00'),
('g2-01', 2, '2569', 'pending', NULL, NULL),
('g2-02', 1, '2569', 'done',    11, '2569-06-18 11:00:00'),
('g2-02', 2, '2569', 'done',    11, '2569-06-18 11:00:00'),
('g2-03', 1, '2569', 'pending', NULL, NULL),
('g2-03', 2, '2569', 'none',    NULL, NULL),
('g2-04', 1, '2569', 'done',    15, '2569-06-20 10:00:00'),
('g2-04', 2, '2569', 'pending', NULL, NULL),
('g2-05', 1, '2569', 'overdue', NULL, NULL),
('g2-05', 2, '2569', 'none',    NULL, NULL),
('g2-06', 1, '2569', 'done',    13, '2569-06-21 14:00:00'),
('g2-06', 2, '2569', 'pending', NULL, NULL),
('g2-07', 1, '2569', 'none',    NULL, NULL),
('g2-07', 2, '2569', 'none',    NULL, NULL);

-- ── audit_log seed ────────────────────────────────────────────
INSERT IGNORE INTO audit_log (user_id, user_name, action, item_id, item_title, round, details, created_at) VALUES
(3,  'นายสมชาย บุญมี',     'save',   'g1-02', '1.2 ผู้สำเร็จการศึกษา',         2, 'บันทึกข้อมูล',     '2569-06-26 09:32:00'),
(2,  'นางสาวมณี จันทร์ดี',  'edit',   'g1-01', '1.1 ผู้เรียนแรกเข้า',           1, 'แก้ไขข้อมูล',     '2569-06-26 08:15:00'),
(9,  'นางรุ่งทิพย์ โสภา',   'save',   'g1-08', '1.8 แบบอย่างที่ดี',             2, 'บันทึกข้อมูล',     '2569-06-25 16:45:00'),
(6,  'นายประเสริฐ มีสุข',   'save',   'g1-05', '1.5 ผล V-net',                  1, 'บันทึกข้อมูล',     '2569-06-24 14:20:00'),
(1,  'ผู้ดูแลระบบ',          'assign', 'g2-04', 'ป.4 เป้าหมายหน่วยงาน',          NULL, 'มอบหมายงาน',  '2569-06-23 10:05:00'),
(10, 'นายวิชัย ดีมาก',      'save',   'g2-01', 'ป.1 โครงการชายแดนใต้',          1, 'บันทึกข้อมูล',     '2569-06-22 09:30:00'),
(4,  'นางสาวอรทัย ศรีดี',   'save',   'g1-03', '1.3 สาขาวิชา',                  1, 'บันทึกข้อมูล',     '2569-06-20 15:50:00'),
(1,  'ผู้ดูแลระบบ',          'user',   NULL,    'นายอนุชา ทำดี',                  NULL, 'เพิ่มผู้ใช้งาน', '2569-06-18 11:20:00');
