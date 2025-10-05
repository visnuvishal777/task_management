const schedule = require('node-schedule');
const { createTransporter } = require('../config/email');
const Task = require('../models/Task');

class NotificationService {
  constructor() {
    this.scheduler = null;
  }

  async sendNotificationEmail(task, user) {
    try {
      console.log('\nPreparing to send email notification:');
      console.log('To:', user.email);
      
      const transporter = await createTransporter();
      console.log('Email transporter created');
      
      const mailOptions = {
        from: process.env.EMAIL_FROM || '"TaskFlow" <noreply@taskflow.com>',
        to: user.email,
        subject: `Task Reminder: ${task.title}`,
        html: `
          <h2>Task Due Soon</h2>
          <p>Hello ${user.name},</p>
          <p>This is a reminder that the following task is due in less than an hour:</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 15px 0;">
            <h3 style="margin: 0 0 10px 0;">${task.title}</h3>
            <p style="margin: 0 0 5px 0;"><strong>Description:</strong> ${task.description}</p>
            <p style="margin: 0 0 5px 0;"><strong>Status:</strong> ${task.status}</p>
            <p style="margin: 0 0 5px 0;"><strong>Priority:</strong> ${task.priority}</p>
            <p style="margin: 0;"><strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleString()}</p>
          </div>
          <p>Please make sure to complete this task on time.</p>
          <p>Best regards,<br>TaskFlow Team</p>
        `
      };

      const info = await transporter.sendMail(mailOptions);
      console.log('Email sent:', info.messageId);
      
      // For development, log the test email URL
      if (process.env.NODE_ENV !== 'production') {
        console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
      }

      return true;
    } catch (error) {
      console.error('Error sending notification email:', error);
      return false;
    }
  }

  async checkUpcomingTasks() {
    try {
      const now = new Date();
      const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

      console.log('\n=== Checking for upcoming tasks ===');
      console.log('Current time:', now.toLocaleTimeString());
      console.log('Checking tasks due before:', oneHourFromNow.toLocaleTimeString());

      // Find all tasks that haven't sent notifications yet
      const tasks = await Task.find({
        notificationSent: { $ne: true }
      }).populate('assignedTo');

      console.log('\nFound tasks:', tasks.length);
      tasks.forEach(task => {
        const dueDate = new Date(task.dueDate);
        const timeUntilDue = dueDate - now;
        const hoursUntilDue = timeUntilDue / (1000 * 60 * 60);
        
        console.log(`\nTask: ${task.title}`);
        console.log(`Due date: ${dueDate.toLocaleString()}`);
        console.log(`Hours until due: ${hoursUntilDue.toFixed(2)}`);
        console.log(`Assigned to: ${task.assignedTo?.email || 'Not assigned'}`);
        
        if (!task.assignedTo) {
          console.log('⚠️ Warning: Task has no assigned user');
        }
      });

      console.log('Found', tasks.length, 'tasks due within the next hour');

      for (const task of tasks) {
        if (task.assignedTo) {
          const dueDate = new Date(task.dueDate);
          const timeUntilDue = dueDate - now;
          const hoursUntilDue = timeUntilDue / (1000 * 60 * 60);

          // Calculate minutes until due for more precise logging
          const minutesUntilDue = timeUntilDue / (1000 * 60);
          
          console.log(`\nTask: ${task.title}`);
          console.log(`Due date: ${dueDate.toLocaleString()}`);
          console.log(`Minutes until due: ${minutesUntilDue.toFixed(0)} minutes`);
          console.log(`Hours until due: ${hoursUntilDue.toFixed(2)} hours`);
          
          // Send notification if due within the next hour (between 0 and 60 minutes)
          if (minutesUntilDue <= 60 && minutesUntilDue > 0) {
            console.log('✉️ Sending notification email...');
            
            try {
              await this.sendNotificationEmail(task, task.assignedTo);
              task.notificationSent = true;
              await task.save();
              console.log('✅ Notification sent and marked in database');
            } catch (error) {
              console.error('❌ Error sending notification:', error);
            }
          } else {
            console.log('⏳ Not sending notification yet - outside 1-hour window');
          }
        }
      }
    } catch (error) {
      console.error('Error checking upcoming tasks:', error);
    }
  }

  start() {
    // For testing, check every 15 seconds
    console.log('Starting notification service - checking every 15 seconds...');
    this.scheduler = schedule.scheduleJob('*/15 * * * * *', async () => {
      await this.checkUpcomingTasks();
    });
  }

  stop() {
    if (this.scheduler) {
      this.scheduler.cancel();
    }
  }
}

module.exports = new NotificationService();
