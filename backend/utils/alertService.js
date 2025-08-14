const axios = require('axios');
const nodemailer = require('nodemailer');

class AlertService {
  constructor() {
    // Slack webhook configuration
    this.slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;

    // Email transporter configuration
    this.emailTransporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.ALERT_EMAIL_USER,
        pass: process.env.ALERT_EMAIL_PASS
      }
    });
  }

  async sendSlackAlert(message) {
    if (!this.slackWebhookUrl) return;

    try {
      await axios.post(this.slackWebhookUrl, {
        text: message,
        blocks: [
          {
            type: 'section',
            text: {
              type: 'mrkdwn',
              text: `:warning: *SYSTEM ALERT*\n${message}`
            }
          }
        ]
      });
    } catch (error) {
      console.error('Failed to send Slack alert', error);
    }
  }

  async sendEmailAlert(message) {
    const alertRecipients = process.env.ALERT_EMAIL_RECIPIENTS.split(',');

    try {
      await Promise.all(alertRecipients.map(recipient => 
        this.emailTransporter.sendMail({
          from: process.env.ALERT_EMAIL_USER,
          to: recipient,
          subject: 'Blogger Webapp - Critical System Alert',
          text: message,
          html: `
            <div style="font-family: Arial, sans-serif; color: #333;">
              <h2 style="color: #ff0000;">CRITICAL SYSTEM ALERT</h2>
              <p>${message}</p>
              <small>Timestamp: ${new Date().toISOString()}</small>
            </div>
          `
        })
      ));
    } catch (error) {
      console.error('Failed to send email alerts', error);
    }
  }
}

const alertService = new AlertService();

module.exports = {
  sendSlackAlert: alertService.sendSlackAlert.bind(alertService),
  sendEmailAlert: alertService.sendEmailAlert.bind(alertService)
};