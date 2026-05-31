-- CreateTable
CREATE TABLE "SysUser" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "nickname" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "avatar" TEXT,
    "gender" INTEGER NOT NULL DEFAULT 0,
    "userType" TEXT NOT NULL DEFAULT 'admin',
    "status" INTEGER NOT NULL DEFAULT 1,
    "isQuit" INTEGER NOT NULL DEFAULT 0,
    "deptId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysRole" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "status" INTEGER NOT NULL DEFAULT 1,
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysMenu" (
    "id" SERIAL NOT NULL,
    "parentId" INTEGER,
    "name" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" INTEGER NOT NULL,
    "path" TEXT,
    "component" TEXT,
    "permission" TEXT,
    "icon" TEXT,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "visible" INTEGER NOT NULL DEFAULT 1,
    "status" INTEGER NOT NULL DEFAULT 1,
    "isFrame" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysMenu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysUserRole" (
    "userId" INTEGER NOT NULL,
    "roleId" INTEGER NOT NULL,

    CONSTRAINT "SysUserRole_pkey" PRIMARY KEY ("userId","roleId")
);

-- CreateTable
CREATE TABLE "SysRoleMenu" (
    "roleId" INTEGER NOT NULL,
    "menuId" INTEGER NOT NULL,

    CONSTRAINT "SysRoleMenu_pkey" PRIMARY KEY ("roleId","menuId")
);

-- CreateTable
CREATE TABLE "SysDept" (
    "id" SERIAL NOT NULL,
    "parentId" INTEGER,
    "deptName" TEXT NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "leader" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "status" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysDept_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysPost" (
    "id" SERIAL NOT NULL,
    "postCode" TEXT NOT NULL,
    "postName" TEXT NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "status" INTEGER NOT NULL DEFAULT 1,
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysPost_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysUserPost" (
    "userId" INTEGER NOT NULL,
    "postId" INTEGER NOT NULL,

    CONSTRAINT "SysUserPost_pkey" PRIMARY KEY ("userId","postId")
);

-- CreateTable
CREATE TABLE "SysDictType" (
    "id" SERIAL NOT NULL,
    "dictName" TEXT NOT NULL,
    "dictType" TEXT NOT NULL,
    "status" INTEGER NOT NULL DEFAULT 1,
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysDictType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysDictData" (
    "id" SERIAL NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "dictLabel" TEXT NOT NULL,
    "dictValue" TEXT NOT NULL,
    "dictTypeId" INTEGER NOT NULL,
    "status" INTEGER NOT NULL DEFAULT 1,
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysDictData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysConfigGroup" (
    "id" SERIAL NOT NULL,
    "groupCode" TEXT NOT NULL,
    "groupName" TEXT NOT NULL,
    "configValues" TEXT NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,
    "status" INTEGER NOT NULL DEFAULT 1,
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysConfigGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysLoginLog" (
    "id" SERIAL NOT NULL,
    "username" TEXT NOT NULL,
    "ipaddr" TEXT NOT NULL,
    "loginLocation" TEXT,
    "browser" TEXT,
    "os" TEXT,
    "status" INTEGER NOT NULL DEFAULT 0,
    "msg" TEXT,
    "loginTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SysLoginLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysOperLog" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "businessType" INTEGER NOT NULL,
    "method" TEXT NOT NULL,
    "requestMethod" TEXT NOT NULL,
    "operatorType" INTEGER NOT NULL DEFAULT 1,
    "operName" TEXT NOT NULL,
    "operUrl" TEXT NOT NULL,
    "operIp" TEXT NOT NULL,
    "operParam" TEXT,
    "jsonResult" TEXT,
    "status" INTEGER NOT NULL DEFAULT 0,
    "errorMsg" TEXT,
    "operTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SysOperLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysJob" (
    "id" SERIAL NOT NULL,
    "jobName" TEXT NOT NULL,
    "jobGroup" TEXT NOT NULL DEFAULT 'DEFAULT',
    "invokeTarget" TEXT NOT NULL,
    "cronExpression" TEXT NOT NULL,
    "concurrent" INTEGER NOT NULL DEFAULT 1,
    "status" INTEGER NOT NULL DEFAULT 0,
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SysJobLog" (
    "id" SERIAL NOT NULL,
    "jobName" TEXT NOT NULL,
    "jobGroup" TEXT NOT NULL,
    "invokeTarget" TEXT NOT NULL,
    "jobMessage" TEXT,
    "status" INTEGER NOT NULL DEFAULT 0,
    "exceptionInfo" TEXT,
    "startTime" TIMESTAMP(3) NOT NULL,
    "stopTime" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SysJobLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SysUser_username_key" ON "SysUser"("username");

-- CreateIndex
CREATE UNIQUE INDEX "SysRole_code_key" ON "SysRole"("code");

-- CreateIndex
CREATE UNIQUE INDEX "SysPost_postCode_key" ON "SysPost"("postCode");

-- CreateIndex
CREATE UNIQUE INDEX "SysDictType_dictType_key" ON "SysDictType"("dictType");

-- CreateIndex
CREATE UNIQUE INDEX "SysConfigGroup_groupCode_key" ON "SysConfigGroup"("groupCode");

-- AddForeignKey
ALTER TABLE "SysUser" ADD CONSTRAINT "SysUser_deptId_fkey" FOREIGN KEY ("deptId") REFERENCES "SysDept"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysMenu" ADD CONSTRAINT "SysMenu_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "SysMenu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysUserRole" ADD CONSTRAINT "SysUserRole_userId_fkey" FOREIGN KEY ("userId") REFERENCES "SysUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysUserRole" ADD CONSTRAINT "SysUserRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "SysRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysRoleMenu" ADD CONSTRAINT "SysRoleMenu_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "SysRole"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysRoleMenu" ADD CONSTRAINT "SysRoleMenu_menuId_fkey" FOREIGN KEY ("menuId") REFERENCES "SysMenu"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysDept" ADD CONSTRAINT "SysDept_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "SysDept"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysUserPost" ADD CONSTRAINT "SysUserPost_userId_fkey" FOREIGN KEY ("userId") REFERENCES "SysUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysUserPost" ADD CONSTRAINT "SysUserPost_postId_fkey" FOREIGN KEY ("postId") REFERENCES "SysPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SysDictData" ADD CONSTRAINT "SysDictData_dictTypeId_fkey" FOREIGN KEY ("dictTypeId") REFERENCES "SysDictType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
